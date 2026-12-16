import test from 'node:test';
import assert from 'node:assert/strict';
import { setUserPermission } from './userPermissions';

test('enabling a write permission includes view without changing other pages', () => {
  const permissions: Parameters<typeof setUserPermission>[0] = {
    berita: ['view'], media: ['view'],
  };
  const updated = setUserPermission(permissions, 'berita', 'edit', true);
  assert.deepEqual(updated, { berita: ['view', 'edit'], media: ['view'] });
  assert.deepEqual(permissions, { berita: ['view'], media: ['view'] });
  assert.deepEqual(setUserPermission({}, 'agenda', 'create', true), {
    agenda: ['view', 'create'],
  });
});

test('disabling view removes every write permission for that page only', () => {
  assert.deepEqual(setUserPermission({
    users: ['view', 'create', 'edit', 'delete'],
    berita: ['view'],
  }, 'users', 'view', false), { users: [], berita: ['view'] });
});

test('disabling a write preserves view and other writes without duplicates', () => {
  assert.deepEqual(setUserPermission({
    media: ['view', 'create', 'edit'],
  }, 'media', 'edit', false), { media: ['view', 'create'] });
  assert.deepEqual(setUserPermission({
    media: ['view', 'edit'],
  }, 'media', 'edit', true), { media: ['view', 'edit'] });
});

test('users-page grants cannot be enabled and stale grants are cleared', () => {
  const permissions: Parameters<typeof setUserPermission>[0] = {
    users: ['view', 'create', 'edit', 'delete'], berita: ['view'],
  };
  for (const action of ['view', 'create', 'edit', 'delete'] as const) {
    assert.deepEqual(setUserPermission(permissions, 'users', action, true), {
      users: [], berita: ['view'],
    });
  }
  assert.deepEqual(permissions.users, ['view', 'create', 'edit', 'delete']);
});
