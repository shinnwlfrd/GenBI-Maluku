import assert from 'node:assert/strict';
import test from 'node:test';
import { applyContentChanges, projectAdminContent, projectPublicContent, saveContentVersion } from '../../api/_content.js';

const user = {
  id: 'writer', username: 'writer', name: 'Writer', role: 'Author' as const, active: true,
  permissions: { berita: ['view', 'create'] as ('view' | 'create')[] },
};
const document = {
  posts: [{ id: 'p1', title: 'Public', status: 'Published' }, { id: 'p2', title: 'Secret', status: 'Draft' }],
  events: [{ id: 'e1', status: 'Published' }, { id: 'e2', status: 'Draft' }],
  programs: [], divisions: [], orgUnits: [], galleryAlbums: [],
  members: [{ id: 'm1', photoConsent: false, photoUrl: 'secret.jpg', portraitKey: 'secret' }],
  scholarship: {}, stats: [], partners: [], subscribers: [{ id: 's1', email: 'private@example.com' }],
  auditLogs: [{ id: 'a1', actor: 'Private' }], masterData: {},
  leadership: {
    activePeriod: '2026', draft: { members: [{ id: 'draft-secret' }] },
    archives: [{ id: 'old', members: [{ id: 'm2', photoConsent: false, photoUrl: 'old-secret.jpg', portraitKey: 'secret' }] }],
  },
  accounts: [{ password_hash: 'never-public' }], unknownPrivate: 'never-public',
};

test('public projection omits private fields, unpublished records and nonconsensual archived photos', () => {
  const projected = projectPublicContent(document) as any;
  assert.equal(projected.posts.length, 1);
  assert.equal(projected.events.length, 1);
  for (const key of ['accounts', 'subscribers', 'auditLogs', 'unknownPrivate']) assert.equal(key in projected, false);
  assert.equal('draft' in projected.leadership, false);
  assert.equal('photoUrl' in projected.members[0], false);
  assert.equal('portraitKey' in projected.leadership.archives[0].members[0], false);
  assert.equal(document.members[0].photoUrl, 'secret.jpg');
});

test('admin projection supplies only fields with view permissions, never accounts', () => {
  const result = projectAdminContent(document, user) as any;
  assert.deepEqual(result.posts, document.posts);
  for (const key of ['orgUnits', 'divisions', 'masterData']) assert.deepEqual(result[key], document[key as keyof typeof document]);
  assert.equal('draft' in result.leadership, false);
  for (const key of ['members', 'events', 'subscribers', 'auditLogs', 'accounts', 'stats']) assert.equal(key in result, false);
  const superUser = { ...user, role: 'Super Admin' as const };
  assert.equal('accounts' in projectAdminContent(document, superUser), false);
  assert.equal('auditLogs' in projectAdminContent(document, superUser), true);
});

test('scholarship editing is a scalar edit even when its internal collections change', () => {
  const editor = { ...user, permissions: { beasiswa: ['view', 'edit'] as ('view' | 'edit')[] } };
  const previous = { scholarship: { requirements: ['Old'], faqs: [] } };
  assert.doesNotThrow(() => applyContentChanges(previous, {
    scholarship: { requirements: ['Old', 'New'], faqs: [{ question: 'New?', answer: 'Yes' }] },
  }, editor));
});

test('array diff distinguishes creation, editing and deletion and preserves unrelated fields', () => {
  const next = applyContentChanges(document, { posts: [...document.posts, { id: 'p3', title: 'New', status: 'Draft' }] }, user);
  assert.equal((next.posts as any[]).length, 3);
  assert.deepEqual(next.subscribers, document.subscribers);
  assert.throws(() => applyContentChanges(document, { posts: [{ ...document.posts[0], title: 'Edited' }, document.posts[1]] }, user), /403/);
  assert.throws(() => applyContentChanges(document, { posts: [document.posts[0]] }, user), /403/);
  assert.throws(() => applyContentChanges(document, { subscribers: [] }, user), /403/);
  assert.throws(() => applyContentChanges(document, { accounts: [] }, { ...user, role: 'Super Admin' }), /400/);
  assert.throws(() => applyContentChanges(document, { auditLogs: [] }, { ...user, role: 'Super Admin' }), /400/);
  assert.throws(() => applyContentChanges(document, { posts: [{ id: 'same' }, { id: 'same' }] }, user), /400/);
  assert.throws(() => applyContentChanges(document, { posts: null }, user), /400/);
});

test('fake leadership activation cannot alter protected active state or archives', () => {
  const manager = { ...user, permissions: { kepengurusan: ['view', 'edit'] as ('view' | 'edit')[] } };
  assert.throws(() => applyContentChanges(document, { leadership: { ...document.leadership, activePeriod: '2027' } }, manager), /400/);
  assert.throws(() => applyContentChanges(document, { leadership: { ...document.leadership, archives: [] } }, manager), /400/);
});

test('CAS uses the exact text version and reports conflicts without overwriting', async () => {
  const calls: { text: string; args: unknown[] }[] = [];
  const sql = { async query(text: string, args: unknown[]) { calls.push({ text, args }); return []; } };
  await assert.rejects(saveContentVersion(sql, document, '2026-12-16 10:11:12.123456+00'), /409/);
  assert.match(calls[0].text, /updated_at::text\s*=\s*\$2/);
  assert.equal(calls[0].args[1], '2026-12-16 10:11:12.123456+00');
  calls.length = 0;
  await assert.rejects(saveContentVersion(sql, document, null), /409/);
  assert.match(calls[0].text, /ON CONFLICT.*DO NOTHING/s);
  const saved = await saveContentVersion({ async query() { return [{ version: 'exact db text' }]; } }, document, null);
  assert.equal(saved, 'exact db text');
});

test('master category lists support edits without requiring record IDs', () => {
  const manager = { ...user, permissions: { master: ['view', 'edit'] as ('view' | 'edit')[] } };
  const previous = { ...document, masterData: { newsCategories: ['Old'], eventCategories: [], regionalTeams: [] } };
  const next = applyContentChanges(previous, {
    masterData: { ...previous.masterData, newsCategories: ['New'] },
  }, manager);
  assert.deepEqual((next.masterData as any).newsCategories, ['New']);
  assert.throws(() => applyContentChanges(previous, {
    masterData: { ...previous.masterData, newsCategories: ['Old', 'New'] },
  }, manager), /403/);
});

test('archived gallery parent images are hidden when their member did not consent', () => {
  const result = projectPublicContent({
    galleryAlbums: [{ id: 'archive', items: [{
      id: 'portrait', imageUrl: 'private.jpg',
      archivedMember: { photoConsent: false, photoUrl: 'private.jpg', portraitKey: 'private' },
    }] }],
  }) as any;
  assert.equal('imageUrl' in result.galleryAlbums[0].items[0], false);
  assert.equal('photoUrl' in result.galleryAlbums[0].items[0].archivedMember, false);
});

test('officer photos without explicit consent are hidden, while ordinary gallery media remains public', () => {
  const result = projectPublicContent({
    members: [{ id: 'old', photoUrl: 'private.jpg', portraitKey: 'private' }],
    galleryAlbums: [{ id: 'gallery', items: [{ id: 'photo', imageUrl: 'public.jpg' }] }],
  }) as any;
  assert.equal('photoUrl' in result.members[0], false);
  assert.equal('portraitKey' in result.members[0], false);
  assert.equal(result.galleryAlbums[0].items[0].imageUrl, 'public.jpg');
});

test('editing an album does not grant permission to create or delete its media items', () => {
  const editor = { ...user, permissions: { media: ['view', 'edit'] as ('view' | 'edit')[] } };
  const previous = { galleryAlbums: [{ id: 'album', items: [{ id: 'photo', caption: 'Old' }] }] };
  assert.throws(() => applyContentChanges(previous, {
    galleryAlbums: [{ id: 'album', items: [] }],
  }, editor), /403/);
  assert.throws(() => applyContentChanges(previous, {
    galleryAlbums: [{ id: 'album', items: [{ id: 'photo', caption: 'Old' }, { id: 'new' }] }],
  }, editor), /403/);
  assert.doesNotThrow(() => applyContentChanges(previous, {
    galleryAlbums: [{ id: 'album', items: [{ id: 'photo', caption: 'New' }] }],
  }, editor));
});

test('database failure during save propagates instead of returning a bundled success', async () => {
  await assert.rejects(saveContentVersion({
    async query() { throw new Error('database unavailable'); },
  }, document, null), /database unavailable/);
});
