import test from 'node:test';
import assert from 'node:assert/strict';
import { cmsChanges } from './cmsChanges';

test('only changed editable sections are submitted, never audit or unknown keys', () => {
  const original = { posts: [{ id: 'a' }], members: [], auditLogs: [], secret: 'private' };
  const next = { ...original, members: [{ id: 'b' }], auditLogs: [{ id: 'log' }], secret: 'changed' };
  assert.deepEqual(cmsChanges(original, next), { members: [{ id: 'b' }] });
});
test('an unchanged document has no changes', () => {
  assert.deepEqual(cmsChanges({ posts: [] }, { posts: [] }), {});
});
