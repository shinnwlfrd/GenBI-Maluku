import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { ADMIN_PAGES, type AdminUserPublic, type UserPermissions } from '../src/utils/accessControl.js';
import { findUserById, findUserByUsername, publicUser, verifyPassword, type AdminUserRecord } from './_users.js';

export interface ApiRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface ApiResponseLike {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponseLike;
  json(body: unknown): ApiResponseLike;
}

const COOKIE_NAME = 'genbi_admin';
const SESSION_MS = 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 12;

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || '';
}

export function isAdminConfigured(): boolean {
  return getAdminPassword().length >= MIN_PASSWORD_LENGTH ||
    Boolean(process.env.DATABASE_URL && process.env.SESSION_SECRET);
}

export function bootstrapUser(): AdminUserRecord {
  return {
    id: 'bootstrap', username: 'admin', name: 'Super Admin', role: 'Super Admin', active: true,
    permissions: Object.fromEntries(ADMIN_PAGES.map(({ id }) => [id, ['view', 'create', 'edit', 'delete']])) as UserPermissions,
    password_hash: '',
    session_version: Number.parseInt(createHash('sha256').update(getAdminPassword()).digest('hex').slice(0, 12), 16),
  };
}

let derivedKeyCache: { fingerprint: string; key: Buffer } | null = null;

function signingKey(): Buffer | string {
  const secret = process.env.SESSION_SECRET || '';
  if (secret) return secret;
  const fingerprint = createHash('sha256').update(getAdminPassword()).digest('hex');
  if (!derivedKeyCache || derivedKeyCache.fingerprint !== fingerprint) {
    derivedKeyCache = {
      fingerprint,
      key: scryptSync(getAdminPassword(), 'genbi-admin-session-v1', 32),
    };
  }
  return derivedKeyCache.key;
}

function sign(value: string): string {
  return createHmac('sha256', signingKey()).update(value).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  // Hash both sides first so the comparison is always same-length and does
  // not leak the expected length through an early return.
  const ba = createHash('sha256').update(a).digest();
  const bb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ba, bb);
}

// --- Login rate limiting (best effort, per warm serverless instance) ---
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: ApiRequestLike): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const realIp = req.headers?.['x-real-ip'];
  const realFirst = Array.isArray(realIp) ? realIp[0] : realIp;
  return (first || realFirst || 'unknown').split(',')[0].trim();
}

export function loginRateLimit(req: ApiRequestLike): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(clientIp(req));
  if (!entry || entry.resetAt <= now) return { limited: false, retryAfterSec: 0 };
  if (entry.count < LOGIN_MAX_ATTEMPTS) return { limited: false, retryAfterSec: 0 };
  return { limited: true, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
}

export function recordLoginFailure(req: ApiRequestLike): void {
  const now = Date.now();
  const key = clientIp(req);
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (loginAttempts.size > 1000) {
    for (const [k, v] of loginAttempts) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }
}

export function recordLoginSuccess(req: ApiRequestLike): void {
  loginAttempts.delete(clientIp(req));
}

// Browser POSTs always carry Origin; reject cross-origin writes. Requests
// without an Origin header are non-browser clients and rely on SameSite.
export function isSameOrigin(req: ApiRequestLike): boolean {
  const origin = req.headers?.origin;
  const originValue = Array.isArray(origin) ? origin[0] : origin;
  if (!originValue) return true;
  const host = req.headers?.host;
  const hostValue = Array.isArray(host) ? host[0] : host;
  if (!hostValue) return false;
  try {
    return new URL(originValue).host.toLowerCase() === hostValue.toLowerCase();
  } catch {
    return false;
  }
}

export function passwordMatches(input: unknown, username: unknown = ''): boolean {
  if (typeof username !== 'string' || !['', 'admin'].includes(username.trim().toLowerCase())) return false;
  if (getAdminPassword().length < MIN_PASSWORD_LENGTH) return false;
  if (typeof input !== 'string' || input.length === 0) return false;
  return safeEqual(input, getAdminPassword());
}

export async function authenticateUser(
  username: unknown, password: unknown,
  lookup: (username: string) => Promise<AdminUserRecord | null> = findUserByUsername,
): Promise<AdminUserRecord | null> {
  if (passwordMatches(password, username)) return bootstrapUser();
  if (typeof username !== 'string') return null;
  const normalized = username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(normalized) || ['admin', 'bootstrap'].includes(normalized)) return null;
  const candidate = await lookup(normalized);
  return candidate?.active && await verifyPassword(password, candidate.password_hash) ? candidate : null;
}

function cookieValue(req: ApiRequestLike): string | null {
  const raw = req.headers?.cookie;
  const header = Array.isArray(raw) ? raw.join('; ') : raw || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE_NAME) return rest.join('=');
  }
  return null;
}

export function createSessionToken(user: Pick<AdminUserRecord, 'id' | 'session_version'>, expiry = Date.now() + SESSION_MS): string {
  const payload = Buffer.from(JSON.stringify({ id: user.id, version: user.session_version, expiry })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export async function getSessionUser(
  req: ApiRequestLike, lookup: (id: string) => Promise<AdminUserRecord | null> = findUserById,
): Promise<AdminUserPublic | null> {
  if (!isAdminConfigured()) return null;
  const value = cookieValue(req);
  if (!value || value.length > 2048) return null;
  const parts = value.split('.');
  if (parts.length !== 2 || !parts[0] || !safeEqual(parts[1], sign(parts[0]))) return null;
  let payload: { id: string; version: number; expiry: number };
  try {
    payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  } catch { return null; }
  if (!payload || typeof payload.id !== 'string' || !Number.isSafeInteger(payload.version) ||
      !Number.isSafeInteger(payload.expiry) || payload.expiry <= Date.now()) return null;
  const user = payload.id === 'bootstrap'
    ? (getAdminPassword().length >= MIN_PASSWORD_LENGTH ? bootstrapUser() : null)
    : await lookup(payload.id);
  if (!user?.active || user.session_version !== payload.version) return null;
  return publicUser(user);
}

function secureFlag(req: ApiRequestLike): string {
  const proto = req.headers?.['x-forwarded-proto'];
  const hostHeader = req.headers?.host;
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader || '')
    .split(':')[0]
    .toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  return isLocal && proto !== 'https' ? '' : '; Secure';
}

export function setSessionCookie(
  res: ApiResponseLike, req: ApiRequestLike, user: Pick<AdminUserRecord, 'id' | 'session_version'>,
): void {
  const value = createSessionToken(user);
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(
      SESSION_MS / 1000
    )}${secureFlag(req)}`
  );
}

export function clearSessionCookie(res: ApiResponseLike, req: ApiRequestLike): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag(req)}`
  );
}

export function parseBody(req: ApiRequestLike): Record<string, unknown> {
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? (req.body as Record<string, unknown>)
    : {};
}
