import { randomBytes } from 'node:crypto';
import { getSessionUser, isSameOrigin, parseBody, type ApiRequestLike, type ApiResponseLike } from '../_session.js';
import { apiError, type QueryExecutor } from '../_content.js';
import { assertUserMutationAllowed, hashPassword, publicUser, userSql, validateUserInput, type AdminUserRecord } from '../_users.js';

export function createUsersHandler(dependencies: { getUser?: typeof getSessionUser; sql?: QueryExecutor } = {}) {
  return (req: ApiRequestLike, res: ApiResponseLike) => handleUsers(req, res, dependencies);
}

async function handleUsers(
  req: ApiRequestLike, res: ApiResponseLike,
  dependencies: { getUser?: typeof getSessionUser; sql?: QueryExecutor },
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (req.method === 'POST' && !isSameOrigin(req)) return res.status(403).json({ error: 'Permintaan tidak sah.' });
  try {
    const actor = await (dependencies.getUser ?? getSessionUser)(req);
    if (!actor) return res.status(401).json({ error: 'Silakan masuk dulu.' });
    if (actor.role !== 'Super Admin') return res.status(403).json({ error: 'Hanya Super Admin yang dapat mengelola akun.' });
    const sql = dependencies.sql ?? (process.env.DATABASE_URL ? userSql() : null);
    if (!sql) return res.status(503).json({ error: 'Server belum dikonfigurasi.' });
    if (req.method === 'GET') {
      const rows = await sql.query('SELECT id, username, name, role, active, permissions, session_version FROM admin_users ORDER BY username', []);
      return res.status(200).json({ users: rows.map((row) => publicUser(row as AdminUserRecord)) });
    }
    const body = parseBody(req);
    if (!['create', 'update', 'delete'].includes(body.action as string)) throw new Error('400: Aksi tidak valid.');
    const action = body.action as string;
    const id = action === 'create' ? randomBytes(16).toString('hex') : body.id;
    if (typeof id !== 'string' || !id || id === 'bootstrap') throw new Error('400: Akun tidak valid.');
    if (action !== 'create' && (!Number.isSafeInteger(body.revision) || (body.revision as number) < 1)) {
      throw new Error('400: Revisi akun wajib berupa bilangan bulat positif.');
    }
    let input: Record<string, unknown> = action === 'create' ? {} : { expected_revision: body.revision };
    if (action !== 'delete') {
      const validated = validateUserInput(body, action === 'create');
      input = {
        ...input,
        username: validated.username, name: validated.name, role: validated.role,
        active: validated.active, permissions: validated.permissions,
        password_hash: validated.password ? await hashPassword(validated.password) : null,
      };
    }
    if (action !== 'create') {
      const existing = await sql.query('SELECT id, username, name, role, active, permissions, session_version FROM admin_users', []);
      const previous = existing.find((user) => user.id === id) as AdminUserRecord | undefined;
      if (!previous) throw new Error('404: Akun tidak ditemukan.');
      if (previous.session_version !== body.revision) throw new Error('409: Akun telah berubah. Muat ulang sebelum menyimpan.');
      assertUserMutationAllowed(
        actor, previous,
        action === 'delete' ? null : { ...previous, ...input } as AdminUserRecord,
        existing.filter((user) => user.active && user.role === 'Super Admin').length,
      );
    }
    // The database function serializes mutations before checking last-super and self-lockout rules.
    const rows = await sql.query(
      'SELECT manage_admin_user($1, $2, $3, $4::jsonb) AS result',
      [actor.id, action, id, JSON.stringify(input)],
    );
    const result = rows[0]?.result;
    const users = await sql.query('SELECT id, username, name, role, active, permissions, session_version FROM admin_users ORDER BY username', []);
    return res.status(200).json({ saved: true, user: result ? publicUser(result) : null, users: users.map((user) => publicUser(user as AdminUserRecord)) });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23505') return res.status(409).json({ error: 'Nama pengguna sudah digunakan.' });
    const safe = apiError(error);
    return res.status(safe.status).json({ error: safe.error });
  }
}

export default createUsersHandler();
