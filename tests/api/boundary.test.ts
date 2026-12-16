import assert from 'node:assert/strict';
import test from 'node:test';
import { validateContentShape } from '../../api/_content.js';
import { normalizeCmsDocument } from '../../src/utils/adminManagement.js';

const document = normalizeCmsDocument({});
const optionalFields: [string, Record<string, unknown>, string][] = [
  ['members', { ...document.members[0] }, 'photoUrl'],
  ['members', { ...document.members[0] }, 'portraitKey'],
  ['members', { ...document.members[0] }, 'divisionId'],
  ['members', { ...document.members[0] }, 'divisionName'],
  ['members', { ...document.members[0] }, 'teamId'],
  ['members', { ...document.members[0] }, 'teamName'],
  ['posts', { ...document.posts[0] }, 'imageUrl'],
  ['orgUnits', { ...document.orgUnits[0] }, 'jargon'],
  ['events', { ...document.events[0] }, 'documentationAlbumId'],
  ['galleryAlbums', { ...document.galleryAlbums[0] }, 'archivePeriod'],
  ['galleryAlbums', { ...document.galleryAlbums[0] }, 'usedByPostSlug'],
];

for (const [collection, row, field] of optionalFields) {
  test(`boundary rejects non-string ${collection}.${field} without requiring the optional field`, () => {
    for (const invalid of [{ value: 'not a string' }, null, 42, []]) {
      assert.throws(() => validateContentShape({ [collection]: [{ ...row, [field]: invalid }] }), /400/);
    }
    const omitted = { ...row };
    delete omitted[field];
    assert.doesNotThrow(() => validateContentShape({ [collection]: [omitted] }));
    assert.doesNotThrow(() => validateContentShape({ [collection]: [{ ...row, [field]: '' }] }));
  });
}

test('boundary rejects invalid organization scopes and malformed social channel records', () => {
  assert.throws(() => validateContentShape({
    orgUnits: [{ ...document.orgUnits[0], id: 'new-unit', scope: 'unknown' }],
  }), /400/);
  for (const channel of [
    null, 'not-a-record', [],
    { platform: 'TikTok', handle: 'user', url: null },
    { platform: 'Gmail', handle: {}, url: null },
    { platform: 'Instagram', handle: 'user', url: {} },
    { platform: 'YouTube', handle: 'user' },
  ]) {
    assert.throws(() => validateContentShape({
      orgUnits: [{ ...document.orgUnits[0], socialChannels: [channel] }],
    }), /400/);
  }
  for (const scope of ['wilayah', 'komisariat']) {
    assert.doesNotThrow(() => validateContentShape({
      orgUnits: [{
        ...document.orgUnits[0], scope,
        socialChannels: ['Gmail', 'Instagram', 'YouTube'].map((platform) => ({ platform, handle: '', url: null })),
      }],
    }));
  }
});

test('campus accepts a string or null, but never an object on officers or units', () => {
  for (const [key, row] of [['members', document.members[0]], ['orgUnits', document.orgUnits[0]]] as const) {
    for (const campus of [{ name: 'invalid' }, [], 42, false]) {
      assert.throws(() => validateContentShape({ [key]: [{ ...row, campus }] }), /400/);
    }
    for (const campus of [null, 'Kampus Baru']) {
      assert.doesNotThrow(() => validateContentShape({ [key]: [{ ...row, campus }] }));
    }
  }
});

test('nested gallery media and archived portraits cannot contain malformed optional strings or member fields', () => {
  const album = document.galleryAlbums[0];
  const item = album.items[0];
  const member = { name: 'Ayu', role: 'Ketua', unitName: 'GenBI Maluku', photoConsent: true };
  for (const change of [
    { imageUrl: {} }, { archivedMember: null }, { archivedMember: [] },
    { archivedMember: { ...member, name: {} } },
    { archivedMember: { ...member, role: 42 } },
    { archivedMember: { ...member, unitName: null } },
    { archivedMember: { ...member, photoConsent: 'yes' } },
    { archivedMember: { ...member, portraitKey: {} } },
  ]) {
    assert.throws(() => validateContentShape({
      galleryAlbums: [{ ...album, items: [{ ...item, ...change }] }],
    }), /400/);
  }
  assert.doesNotThrow(() => validateContentShape({
    galleryAlbums: [{ ...album, items: [{ ...item, archivedMember: member }] }],
  }));
});

test('scholarship stage and FAQ entries require records with the expected string fields', () => {
  const scholarship = document.scholarship;
  for (const [key, row, fields] of [
    ['stages', scholarship.stages[0], ['stepNumber', 'title', 'dateRange', 'description']],
    ['faqs', scholarship.faqs[0], ['question', 'answer']],
  ] as const) {
    for (const invalid of [null, 'not-a-record', [], ...fields.map((field) => ({ ...row, [field]: {} }))]) {
      assert.throws(() => validateContentShape({ scholarship: { ...scholarship, [key]: [invalid] } }), /400/);
    }
  }
  assert.doesNotThrow(() => validateContentShape({ scholarship }));
});
