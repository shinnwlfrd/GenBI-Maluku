import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

// Single-admin session auth for the CMS write path.
// Password lives only in the ADMIN_PASSWORD env var (server-side, e.g.
// Vercel env). A successful login sets an httpOnly cookie whose value is
// "<expiry>.<hmac>". The HMAC key is SESSION_SECRET when set; otherwise it
// is derived from the password with scrypt, so a stolen cookie cannot be
// brute-forced cheaply and rotating either secret invalidates all sessions.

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
  return getAdminPassword().length >= MIN_PASSWORD_LENGTH;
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

export function passwordMatches(input: unknown): boolean {
  if (typeof input !== 'string' || input.length === 0) return false;
  return safeEqual(input, getAdminPassword());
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

export function hasValidSession(req: ApiRequestLike): boolean {
  if (!getAdminPassword()) return false;
  const value = cookieValue(req);
  if (!value) return false;
  const [expiry, signature] = value.split('.');
  if (!expiry || !signature) return false;
  const exp = Number(expiry);
  if (!Number.isFinite(exp) || exp <= Date.now()) return false;
  return safeEqual(signature, sign(expiry));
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

export function setSessionCookie(res: ApiResponseLike, req: ApiRequestLike): void {
  const expiry = String(Date.now() + SESSION_MS);
  const value = `${expiry}.${sign(expiry)}`;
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
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return req.body && typeof req.body === 'object'
    ? (req.body as Record<string, unknown>)
    : {};
}
