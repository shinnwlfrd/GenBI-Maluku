import assert from 'node:assert/strict';
import test from 'node:test';
import * as sessions from '../../api/_session.js';
import * as users from '../../api/_users.js';
import { hasPermission } from '../../src/utils/accessControl.js';
import login from '../../api/admin/login.js';
import me from '../../api/admin/me.js';

const editor = {
  id: 'u1', username: 'editor', name: 'Editor', role: 'Editor' as const,
  active: true, permissions: { berita: ['view', 'create'] as ('view' | 'create')[] },
  password_hash: '', session_version: 2,
};

function response() {
  return {
    code: 200, body: null as any, headers: {} as Record<string, string>,
    setHeader(name: string, value: string) { this.headers[name] = value; },
    status(code: number) { this.code = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
}

test('permissions deny missing grants and inactive users; super admins have every grant', () => {
  assert.equal(hasPermission(editor, 'berita', 'create'), true);
  assert.equal(hasPermission(editor, 'berita', 'delete'), false);
  assert.equal(hasPermission(null, 'berita', 'view'), false);
  assert.equal(hasPermission({ ...editor, active: false }, 'berita', 'view'), false);
  assert.equal(hasPermission({ ...editor, role: 'Super Admin' }, 'users', 'delete'), true);
});

test('password hashes are salted, verify only correct passwords and reject malformed hashes', async () => {
  const first = await users.hashPassword('a-long-test-password');
  const second = await users.hashPassword('a-long-test-password');
  assert.notEqual(first, second);
  assert.equal(await users.verifyPassword('a-long-test-password', first), true);
  assert.equal(await users.verifyPassword('wrong-password', first), false);
  assert.equal(await users.verifyPassword('anything', 'scrypt$bad$bad'), false);
  assert.equal(JSON.stringify(users.publicUser({ ...editor, password_hash: first })).includes(first), false);
});

test('reserved usernames, invalid permissions, short passwords and self-lockout are rejected', () => {
  const valid = { username: 'writer', name: 'Writer', role: 'Editor', active: true, permissions: {}, password: 'long-test-password' };
  assert.equal(users.validateUserInput(valid, true).username, 'writer');
  for (const username of ['admin', ' ADMIN ', 'bootstrap', 'bad user']) {
    assert.throws(() => users.validateUserInput({ ...valid, username }, true));
  }
  assert.throws(() => users.validateUserInput({ ...valid, permissions: { invented: ['view'] } }, true));
  assert.throws(() => users.validateUserInput({ ...valid, permissions: { berita: ['publish'] } }, true));
  assert.throws(() => users.validateUserInput({ ...valid, password: 'short' }, true));
  const superUser = { ...editor, role: 'Super Admin' as const };
  assert.throws(() => users.assertUserMutationAllowed(superUser, superUser, null, 2));
  assert.throws(() => users.assertUserMutationAllowed(superUser, superUser, { ...superUser, active: false }, 2));
  assert.throws(() => users.assertUserMutationAllowed({ ...superUser, id: 'other' }, superUser, { ...superUser, role: 'Editor' }, 1));
});

test('identified sessions reject tampering, expiry, old cookies, inactive/deleted users and changed version', async () => {
  process.env.ADMIN_PASSWORD = 'test-bootstrap-password-only';
  process.env.SESSION_SECRET = 'test-session-secret-only';
  const res = response();
  sessions.setSessionCookie(res, { headers: { host: 'localhost' } }, editor);
  const cookie = res.headers['Set-Cookie'].split(';')[0];
  const req = { headers: { cookie } };
  const identified = await sessions.getSessionUser(req, async () => editor);
  assert.equal(identified?.id, 'u1');
  assert.equal(identified?.revision, 2);
  assert.equal(await sessions.getSessionUser(req, async () => ({ ...editor, active: false })), null);
  assert.equal(await sessions.getSessionUser(req, async () => ({ ...editor, session_version: 3 })), null);
  assert.equal(await sessions.getSessionUser(req, async () => null), null);
  assert.equal(await sessions.getSessionUser({ headers: { cookie: `${cookie}x` } }, async () => editor), null);
  assert.equal(await sessions.getSessionUser({ headers: { cookie: 'genbi_admin=9999999999999.old-signature' } }, async () => editor), null);
  const token = sessions.createSessionToken(editor, Date.now() - 1);
  assert.equal(await sessions.getSessionUser({ headers: { cookie: `genbi_admin=${token}` } }, async () => editor), null);
});

test('bootstrap password cannot authenticate an arbitrary username and me exposes identity only', async () => {
  process.env.ADMIN_PASSWORD = 'test-bootstrap-password-only';
  process.env.SESSION_SECRET = 'test-session-secret-only';
  delete process.env.DATABASE_URL;
  const bad = response();
  await login({ method: 'POST', headers: {}, body: { username: 'someone-else', password: 'test-bootstrap-password-only' } }, bad);
  assert.equal(bad.code, 401);
  const good = response();
  await login({ method: 'POST', headers: {}, body: { username: 'admin', password: 'test-bootstrap-password-only' } }, good);
  assert.equal(good.code, 200);
  const state = response();
  await me({ method: 'GET', headers: { cookie: good.headers['Set-Cookie'].split(';')[0] } }, state);
  assert.equal(state.body.loggedIn, true);
  assert.equal(state.body.user.id, 'bootstrap');
  assert.equal(state.body.user.name, 'Super Admin');
  assert.equal('password_hash' in state.body.user, false);
});

test('rotating the bootstrap password invalidates an existing bootstrap session even with SESSION_SECRET', async () => {
  process.env.ADMIN_PASSWORD = 'original-bootstrap-password';
  process.env.SESSION_SECRET = 'test-session-secret-only';
  const token = sessions.createSessionToken(sessions.bootstrapUser());
  process.env.ADMIN_PASSWORD = 'rotated-bootstrap-password';
  assert.equal(await sessions.getSessionUser({ headers: { cookie: `genbi_admin=${token}` } }), null);
});

test('named login checks its own password and status, never promotes a named user to bootstrap', async () => {
  process.env.ADMIN_PASSWORD = 'test-bootstrap-password-only';
  const named = { ...editor, password_hash: await users.hashPassword('named-password-only') };
  const lookup = async (username: string) => username === 'editor' ? named : null;
  assert.equal((await sessions.authenticateUser('editor', 'named-password-only', lookup))?.id, 'u1');
  assert.equal(await sessions.authenticateUser('editor', 'test-bootstrap-password-only', lookup), null);
  assert.equal(await sessions.authenticateUser('missing', 'named-password-only', lookup), null);
  assert.equal(await sessions.authenticateUser('editor', 'named-password-only', async () => ({ ...named, active: false })), null);
  assert.equal((await sessions.authenticateUser('', 'test-bootstrap-password-only', lookup))?.id, 'bootstrap');
});
