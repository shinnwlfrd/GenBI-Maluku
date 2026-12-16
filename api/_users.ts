import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { AdminRole } from '../src/types.js';
import { ADMIN_PAGES, type AdminUserPublic, type UserPermissions } from '../src/utils/accessControl.js';

export interface AdminUserRecord extends AdminUserPublic {
  password_hash: string;
  session_version: number;
}

export function userSql() {
  if (!process.env.DATABASE_URL) throw new Error('Database unavailable');
  return neon(process.env.DATABASE_URL);
}

export function publicUser(user: AdminUserRecord | AdminUserPublic): AdminUserPublic {
  return {
    id: user.id, username: user.username, name: user.name, role: user.role,
    active: user.active, permissions: user.permissions,
    revision: 'session_version' in user ? user.session_version : user.revision,
  };
}

function derivePassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${(await derivePassword(password, salt)).toString('hex')}`;
}

export async function verifyPassword(password: unknown, hash: string): Promise<boolean> {
  if (typeof password !== 'string' || password.length > 1024) return false;
  const match = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(hash);
  if (!match) return false;
  const actual = await derivePassword(password, match[1]);
  return timingSafeEqual(actual, Buffer.from(match[2], 'hex'));
}

export async function findUserById(id: string): Promise<AdminUserRecord | null> {
  const rows = await userSql().query('SELECT * FROM admin_users WHERE id = $1', [id]);
  return (rows[0] as AdminUserRecord | undefined) ?? null;
}

export async function findUserByUsername(username: string): Promise<AdminUserRecord | null> {
  if (!process.env.DATABASE_URL) return null;
  const rows = await userSql().query('SELECT * FROM admin_users WHERE username = $1', [username]);
  return (rows[0] as AdminUserRecord | undefined) ?? null;
}

const ROLES: AdminRole[] = ['Super Admin', 'Admin Konten', 'Editor', 'Author', 'Media Manager', 'Event Coordinator', 'Viewer/Auditor'];
const ACTIONS = ['view', 'create', 'edit', 'delete'];

export function validateUserInput(input: Record<string, unknown>, creating: boolean) {
  const username = typeof input.username === 'string' ? input.username.trim().toLowerCase() : '';
  if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username) || ['admin', 'bootstrap'].includes(username)) {
    throw new Error('400: Nama pengguna tidak valid atau dicadangkan.');
  }
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 120) throw new Error('400: Nama wajib diisi.');
  if (!ROLES.includes(input.role as AdminRole) || typeof input.active !== 'boolean') throw new Error('400: Peran atau status tidak valid.');
  if (!input.permissions || typeof input.permissions !== 'object' || Array.isArray(input.permissions)) throw new Error('400: Izin tidak valid.');
  for (const [page, actions] of Object.entries(input.permissions)) {
    if (!ADMIN_PAGES.some((entry) => entry.id === page) || !Array.isArray(actions) ||
        actions.some((action) => !ACTIONS.includes(action)) || new Set(actions).size !== actions.length) {
      throw new Error('400: Izin tidak valid.');
    }
  }
  if ((creating || input.password !== undefined && input.password !== '') &&
      (typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 1024)) {
    throw new Error('400: Kata sandi harus berisi 12–1024 karakter.');
  }
  return {
    username, name: input.name.trim(), role: input.role as AdminRole, active: input.active,
    permissions: input.permissions as UserPermissions,
    password: typeof input.password === 'string' && input.password ? input.password : undefined,
  };
}

export function assertUserMutationAllowed(
  actor: AdminUserPublic, previous: AdminUserPublic, next: AdminUserPublic | null, activeSuperCount: number,
) {
  if (previous.id === 'bootstrap') throw new Error('400: Akun bootstrap tidak dapat diubah.');
  if (actor.id === previous.id && (!next || !next.active || next.role !== 'Super Admin')) {
    throw new Error('400: Tidak dapat mengunci akun sendiri.');
  }
  if (previous.active && previous.role === 'Super Admin' &&
      (!next || !next.active || next.role !== 'Super Admin') && activeSuperCount <= 1) {
    throw new Error('400: Super Admin aktif terakhir tidak dapat dihapus atau dinonaktifkan.');
  }
}
