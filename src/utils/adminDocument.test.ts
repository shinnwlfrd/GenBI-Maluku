import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAdminDocument } from './adminDocument';
import { setPostStatuses } from './adminEdits';
import { INITIAL_POSTS } from './cmsLogic';

test('permission-omitted admin collections stay empty, not bundled content', () => {
  const result = normalizeAdminDocument({ orgUnits: [], divisions: [] });
  assert.deepEqual(result.posts, []);
  assert.deepEqual(result.members, []);
  assert.deepEqual(result.subscribers, []);
  assert.deepEqual(result.leadership.archives, []);
  assert.equal(result.scholarship.batchTitle, '');
});

test('bulk status applies to every selected article in one immutable update', () => {
  const source = structuredClone(INITIAL_POSTS);
  const changed = setPostStatuses(source, source.slice(0, 2).map(p => p.id), 'Archived');
  assert.ok(changed.slice(0, 2).every(p => p.status === 'Archived'));
  assert.deepEqual(changed.slice(2), source.slice(2));
  assert.deepEqual(source, INITIAL_POSTS);
});
