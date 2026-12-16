import assert from 'node:assert/strict';
import test from 'node:test';
import * as usersApi from '../../api/admin/users.js';
import { bootstrapUser } from '../../api/_session.js';
import { publicUser, verifyPassword } from '../../api/_users.js';

function response() {
  return {
    code: 200, body: null as any, headers: {} as Record<string, string>,
    setHeader(name: string, value: string) { this.headers[name] = value; },
    status(code: number) { this.code = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
}
const account = {
  id: 'named-super', username: 'named-super', name: 'Named Super',
  role: 'Super Admin' as const, active: true, permissions: {}, session_version: 1,
};

test('users handler is super-only even when the users page is explicitly granted', async () => {
  const handler = usersApi.createUsersHandler({
    getUser: async () => ({ ...account, role: 'Editor', permissions: { users: ['view', 'create', 'edit', 'delete'] } }),
    sql: { async query() { assert.fail('Non-super must not query accounts'); } },
  });
  const res = response();
  await handler({ method: 'GET' }, res);
  assert.equal(res.code, 403);
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('users create handler hashes passwords and returns only public account fields', async () => {
  let input: any;
  const handler = usersApi.createUsersHandler({
    getUser: async () => bootstrapUser(),
    sql: {
      async query(text, args) {
        if (text.includes('manage_admin_user')) {
          assert.equal(args[1], 'create');
          input = JSON.parse(args[3] as string);
          return [{ result: { ...account, password_hash: input.password_hash } }];
        }
        return [{ ...account, password_hash: 'must-not-escape' }];
      },
    },
  });
  const res = response();
  await handler({ method: 'POST', body: {
    action: 'create', username: 'new-super', name: 'New Super', role: 'Super Admin',
    active: true, permissions: {}, password: 'named-password-only',
  } }, res);
  assert.equal(res.code, 200);
  assert.equal(await verifyPassword('named-password-only', input.password_hash), true);
  assert.equal('password' in input, false);
  assert.equal(res.body.users[0].id, 'named-super');
  assert.equal(res.body.users[0].revision, 1);
  assert.equal(JSON.stringify(res.body).includes('password_hash'), false);
  assert.equal(JSON.stringify(res.body).includes('must-not-escape'), false);
});

test('users handler prevents deleting the last active super and self-lockout before mutation', async () => {
  for (const [actor, body] of [
    [bootstrapUser(), { action: 'delete', id: account.id, revision: 1 }],
    [account, { action: 'delete', id: account.id, revision: 1 }],
    [account, { action: 'update', ...account, active: false, revision: 1 }],
  ] as const) {
    const handler = usersApi.createUsersHandler({
      getUser: async () => actor,
      sql: {
        async query(text) {
          assert.equal(text.includes('manage_admin_user'), false);
          return [account];
        },
      },
    });
    const res = response();
    await handler({ method: 'POST', body }, res);
    assert.equal(res.code, 400);
  }
});

test('public account revision comes from the current stored session version', () => {
  assert.equal(publicUser({ ...account, password_hash: 'private', session_version: 7 }).revision, 7);
});

test('updates and deletes require a positive safe integer revision', async () => {
  const handler = usersApi.createUsersHandler({
    getUser: async () => bootstrapUser(),
    sql: { async query() { assert.fail('Missing or malformed revision must not reach SQL'); } },
  });
  for (const action of ['update', 'delete']) {
    for (const revision of [undefined, null, '1', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      const res = response();
      await handler({ method: 'POST', body: { ...account, action, revision } }, res);
      assert.equal(res.code, 400);
    }
  }
});

test('a stale edit or delete cannot restore or remove a newly disabled account', async () => {
  const handler = usersApi.createUsersHandler({
    getUser: async () => bootstrapUser(),
    sql: {
      async query(text) {
        assert.equal(text.includes('manage_admin_user'), false);
        return [{ ...account, role: 'Editor', active: false, session_version: 2 }];
      },
    },
  });
  for (const action of ['update', 'delete']) {
    const res = response();
    await handler({ method: 'POST', body: { ...account, role: 'Editor', action, revision: 1 } }, res);
    assert.equal(res.code, 409);
    assert.equal('saved' in res.body, false);
  }
});

test('SQL mutations carry the expected revision, including delete, and propagate a locked-row conflict', async () => {
  for (const action of ['update', 'delete']) {
    let mutationAttempted = false;
    const handler = usersApi.createUsersHandler({
      getUser: async () => bootstrapUser(),
      sql: {
        async query(text, args) {
          if (!text.includes('manage_admin_user')) return [{ ...account, role: 'Editor' }];
          mutationAttempted = true;
          assert.equal(args[1], action);
          assert.equal(JSON.parse(args[3] as string).expected_revision, 1);
          // The row changed after the handler's read but before the database acquired its lock.
          throw Object.assign(new Error('409: Akun telah berubah. Muat ulang sebelum menyimpan.'), { code: 'P0001' });
        },
      },
    });
    const res = response();
    await handler({ method: 'POST', body: { ...account, role: 'Editor', action, revision: 1 } }, res);
    assert.equal(mutationAttempted, true);
    assert.equal(res.code, 409);
    assert.equal('saved' in res.body, false);
  }
});
