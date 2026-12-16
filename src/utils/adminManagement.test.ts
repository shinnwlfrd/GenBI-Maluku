import test from 'node:test';
import assert from 'node:assert/strict';
import type { MemberOfficer } from '../types';
import { INITIAL_MEMBERS, INITIAL_POSTS } from './cmsLogic';
import {
  activateLeadership,
  memberGroupLabel,
  normalizeCmsDocument,
  resolveMemberAssignment,
  validateManagementChange,
  type CmsDocument,
} from './adminManagement';

function member(overrides: Partial<MemberOfficer> = {}): MemberOfficer {
  return {
    id: 'member-1', unitId: 'unit-wilayah', scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)', campus: null, name: 'Ayu',
    role: 'Ketua Umum', assignment: 'core', major: '', period: '2026-2027',
    bio: 'Catatan pengurus', photoConsent: true, ...overrides,
  };
}

function document(): CmsDocument {
  return normalizeCmsDocument({
    members: [member()], posts: [], programs: [], events: [], galleryAlbums: [],
    leadership: { activePeriod: '2026-2027', archives: [] },
  });
}

function withDraft(doc = document(), period = '2027-2028'): CmsDocument {
  doc.leadership.draft = { period, members: [member({ id: 'new-chair', period })] };
  return doc;
}

test('normalization fills missing fields without restoring explicitly empty collections', () => {
  const input = { posts: [], members: [], divisions: [], orgUnits: [], subscribers: [] };
  const normalized = normalizeCmsDocument(input);
  for (const key of ['posts', 'members', 'divisions', 'orgUnits', 'subscribers'] as const) {
    assert.deepEqual(normalized[key], []);
  }
  assert.ok(normalized.scholarship.id);
  assert.deepEqual(normalized.leadership.archives, []);
  assert.deepEqual(normalized.masterData.regionalTeams.map((team) => team.name), ['Kehumasan', 'Tim Media']);
  normalized.masterData.regionalTeams[0].name = 'Changed';
  assert.equal(normalizeCmsDocument(input).masterData.regionalTeams[0].name, 'Kehumasan');
  assert.deepEqual(input, { posts: [], members: [], divisions: [], orgUnits: [], subscribers: [] });
});

test('default categories include old content categories and active period uses the latest member period', () => {
  const normalized = normalizeCmsDocument({
    posts: [{ ...INITIAL_POSTS[0], category: 'Kategori Lama' }],
    members: [member({ period: '2024/2025' }), member({ id: 'recent', period: '2028–2029' })],
  });
  assert.ok(normalized.masterData.newsCategories.includes('Kategori Lama'));
  assert.ok(normalized.masterData.newsCategories.includes('Pengumuman'));
  assert.ok(normalized.masterData.eventCategories.includes('Pendidikan'));
  assert.equal(normalized.leadership.activePeriod, '2028–2029');
  const emptyMasters = normalizeCmsDocument({
    masterData: { newsCategories: [], eventCategories: [], regionalTeams: [] },
  });
  assert.deepEqual(emptyMasters.masterData, { newsCategories: [], eventCategories: [], regionalTeams: [] });
});

test('legacy assignment recognizes core roles, maps media/humas, and keeps existing division data', () => {
  for (const role of ['Ketua Umum', 'Wakil Ketua Umum', 'Sekretaris Umum', 'Bendahara Umum']) {
    assert.equal(resolveMemberAssignment(member({ role, assignment: undefined, divisionName: undefined })), 'core');
  }
  const legacy = member({ assignment: undefined, role: 'Koordinator Media Wilayah', divisionName: 'Pengurus Inti' });
  const normalized = normalizeCmsDocument({ members: [legacy] });
  assert.equal(normalized.members[0].assignment, 'regional-team');
  assert.equal(normalized.members[0].teamName, 'Tim Media');
  assert.equal(normalized.members[0].divisionName, 'Pengurus Inti');
  assert.equal(memberGroupLabel(normalized.members[0]), 'Tim Media');
  assert.equal(memberGroupLabel(member()), 'Pengurus Inti');
  const division = member({ assignment: undefined, scope: 'komisariat', unitId: 'unit-unpatti', role: 'Koordinator Divisi Pendidikan', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' });
  assert.equal(resolveMemberAssignment(division), 'division');
  assert.equal(memberGroupLabel(division), 'Pendidikan');
  assert.equal(resolveMemberAssignment(member({ assignment: undefined, role: 'Relawan', divisionName: undefined })), 'regional-team');
  assert.equal(normalizeCmsDocument({ members: [division] }).members[0].divisionId, 'div-pendidikan');
  assert.deepEqual(legacy, member({ assignment: undefined, role: 'Koordinator Media Wilayah', divisionName: 'Pengurus Inti' }));
});

test('unrelated edits accept legacy members but changed core members cannot have a division', () => {
  const previous = document();
  previous.members[0].divisionId = 'div-pendidikan';
  const next = structuredClone(previous);
  next.stats = [];
  assert.doesNotThrow(() => validateManagementChange(previous, next));
  next.members[0].name = 'Changed';
  assert.throws(() => validateManagementChange(previous, next), /inti.*divisi/i);
  delete next.members[0].divisionId;
  assert.doesNotThrow(() => validateManagementChange(previous, next));
});

test('deletion guards cover current members, draft members, posts, programs, and events', () => {
  const previous = document();
  const referenced = member({ id: 'division-member', scope: 'komisariat', unitId: 'unit-unpatti', assignment: 'division', role: 'Anggota Divisi', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' });
  const cases: Array<(doc: CmsDocument) => void> = [
    (doc) => { doc.members = [referenced]; doc.divisions = doc.divisions.filter((d) => d.id !== 'div-pendidikan'); },
    (doc) => { doc.leadership.draft = { period: '2027-2028', members: [referenced] }; doc.divisions = []; },
    (doc) => { doc.posts = [{ ...INITIAL_POSTS[0], unitId: 'unit-unpatti' }]; doc.orgUnits = doc.orgUnits.filter((u) => u.id !== 'unit-unpatti'); },
    (doc) => { doc.programs = normalizeCmsDocument({}).programs; doc.divisions = []; },
    (doc) => { doc.events = normalizeCmsDocument({}).events; doc.orgUnits = doc.orgUnits.filter((u) => u.id !== 'unit-uin'); },
    (doc) => { doc.posts = [INITIAL_POSTS[0]]; doc.masterData.newsCategories = []; },
    (doc) => { doc.events = normalizeCmsDocument({}).events; doc.masterData.eventCategories = []; },
    (doc) => { const team = doc.masterData.regionalTeams[0]; doc.members = [member({ assignment: 'regional-team', role: 'Humas', teamId: team.id, teamName: team.name })]; doc.masterData.regionalTeams = []; },
  ];
  for (const change of cases) {
    const next = structuredClone(previous);
    change(next);
    assert.throws(() => validateManagementChange(previous, next), /digunakan|referensi|ditemukan/i);
  }
});

test('wilayah cannot be removed even when there are no references', () => {
  const previous = document();
  const next = structuredClone(previous);
  next.members = [];
  next.orgUnits = next.orgUnits.filter((unit) => unit.scope !== 'wilayah');
  assert.throws(() => validateManagementChange(previous, next), /wilayah/i);
});

test('master names must be nonblank and unique, and collection IDs cannot be duplicated', () => {
  const previous = document();
  const changes: Array<(doc: CmsDocument) => void> = [
    (doc) => { doc.masterData.newsCategories = ['Pendidikan', ' pendidikan ']; },
    (doc) => { doc.masterData.eventCategories = [' ']; },
    (doc) => { doc.masterData.regionalTeams.push({ id: 'other', name: 'kehumasan', active: true }); },
    (doc) => { doc.divisions[0].name = ''; },
    (doc) => { doc.orgUnits[0].name = ''; },
    (doc) => { doc.members.push(structuredClone(doc.members[0])); },
    (doc) => { doc.divisions.push(structuredClone(doc.divisions[0])); },
    (doc) => { doc.masterData.regionalTeams.push({ id: doc.masterData.regionalTeams[0].id, name: 'Other', active: true }); },
  ];
  for (const change of changes) {
    const next = structuredClone(previous);
    change(next);
    assert.throws(() => validateManagementChange(previous, next), /nama|kosong|unik|duplikat/i);
  }
});

test('regional teams are restricted to wilayah and changed members require existing references', () => {
  const previous = document();
  const next = structuredClone(previous);
  const team = next.masterData.regionalTeams[0];
  next.members = [member({ assignment: 'regional-team', role: 'Humas', teamId: team.id, teamName: team.name, scope: 'komisariat', unitId: 'unit-unpatti' })];
  assert.throws(() => validateManagementChange(previous, next), /wilayah/i);
  next.members = [member({ unitId: 'missing' })];
  assert.throws(() => validateManagementChange(previous, next), /unit|referensi/i);
});

test('draft validates its period, unique members, required fields, and references on ordinary saves', () => {
  const previous = document();
  for (const period of ['', '2027', '27-28', '2028-2027']) {
    assert.throws(() => validateManagementChange(previous, withDraft(structuredClone(previous), period)), /periode/i);
  }
  const next = withDraft(structuredClone(previous));
  next.leadership.draft!.members.push(structuredClone(next.leadership.draft!.members[0]));
  assert.throws(() => validateManagementChange(previous, next), /unik|duplikat/i);
  next.leadership.draft!.members = [member({ unitId: 'missing' })];
  assert.throws(() => validateManagementChange(previous, next), /unit|referensi/i);
  next.leadership.draft!.members = [member({ name: ' ' })];
  assert.throws(() => validateManagementChange(previous, next), /nama/i);
  next.leadership.draft!.members = [];
  assert.doesNotThrow(() => validateManagementChange(previous, next));
});

test('cascaded category renames and deletions without consumers are allowed', () => {
  const previous = document();
  previous.posts = [structuredClone(INITIAL_POSTS[0])];
  const next = structuredClone(previous);
  next.masterData.newsCategories = next.masterData.newsCategories.map((name) => name === 'Pendidikan' ? 'Edukasi' : name);
  next.posts[0].category = 'Edukasi';
  next.masterData.regionalTeams = [];
  assert.doesNotThrow(() => validateManagementChange(previous, next));
});

test('normal writes cannot change active period or forge, alter, or remove archives', () => {
  const previous = document();
  const next = structuredClone(previous);
  next.leadership.activePeriod = '2027-2028';
  assert.throws(() => validateManagementChange(previous, next), /aktivasi|periode/i);
  next.leadership.activePeriod = previous.leadership.activePeriod;
  next.leadership.archives = [{ period: '2025-2026', albumId: 'forged', members: [] }];
  assert.throws(() => validateManagementChange(previous, next), /arsip/i);
  const activated = activateLeadership(withDraft(), '2027-01-01');
  for (const change of [
    (doc: CmsDocument) => { doc.leadership.archives = []; },
    (doc: CmsDocument) => { doc.leadership.archives[0].members[0].name = 'Altered'; },
    (doc: CmsDocument) => { doc.galleryAlbums[0].items[0].caption = 'Altered'; },
    (doc: CmsDocument) => { doc.galleryAlbums = []; },
  ]) {
    const edited = structuredClone(activated);
    change(edited);
    assert.throws(() => validateManagementChange(activated, edited), /arsip/i);
  }
  const reordered = structuredClone(activated);
  reordered.leadership.archives[0] = {
    members: reordered.leadership.archives[0].members,
    albumId: reordered.leadership.archives[0].albumId,
    period: reordered.leadership.archives[0].period,
  };
  assert.doesNotThrow(() => validateManagementChange(activated, reordered));
});

test('activation archives all old periods with immutable full snapshots and consent-safe public albums', () => {
  const source = withDraft();
  source.posts = [structuredClone(INITIAL_POSTS[0])];
  source.members = [
    member({ photoUrl: '/ayu.jpg', portraitKey: 'ketua-pria' }),
    member({ id: 'private', name: 'Bima', period: '2025/2026', photoConsent: false, photoUrl: '/private.jpg', portraitKey: 'koord-pria' }),
    member({ id: 'portrait', name: 'Citra', portraitKey: 'sekretaris-wanita' }),
  ];
  const before = structuredClone(source);
  const activated = activateLeadership(source, '2027-01-02');
  assert.deepEqual(source, before);
  assert.equal(activated.leadership.activePeriod, '2027-2028');
  assert.equal(activated.leadership.draft, undefined);
  assert.equal(activated.members.length, 1);
  assert.equal(activated.members[0].period, '2027-2028');
  assert.ok(activated.orgUnits.every((unit) => unit.period === '2027-2028'));
  assert.deepEqual(activated.posts, before.posts);
  assert.equal(activated.leadership.archives.length, 2);
  assert.equal(activated.galleryAlbums.length, 2);
  for (const archive of activated.leadership.archives) {
    assert.deepEqual(archive.members, before.members.filter((officer) => officer.period === archive.period));
    const album = activated.galleryAlbums.find((item) => item.id === archive.albumId)!;
    assert.equal(album.category, 'Arsip Kepengurusan');
    assert.equal(album.archivePeriod, archive.period);
    assert.equal(album.date, '2027-01-02');
    assert.equal(album.items.length, archive.members.length);
    for (const item of album.items) {
      assert.match(item.caption, /Ketua Umum.*GenBI Maluku/);
      assert.equal(item.archivedMember?.name, item.title);
    }
  }
  const allItems = activated.galleryAlbums.flatMap((album) => album.items);
  assert.equal(allItems.find((item) => item.title === 'Ayu')!.imageUrl, '/ayu.jpg');
  assert.equal(allItems.find((item) => item.title === 'Citra')!.archivedMember?.portraitKey, 'sekretaris-wanita');
  const privateItem = allItems.find((item) => item.title === 'Bima')!;
  assert.equal(privateItem.imageUrl, undefined);
  assert.equal(privateItem.archivedMember?.portraitKey, undefined);
  assert.equal(privateItem.archivedMember?.photoConsent, false);
  assert.ok(activated.leadership.archives.find((archive) => archive.period === '2025/2026')!.members[0].photoUrl);
  activated.leadership.archives[0].members[0].bio = 'Edited snapshot';
  activated.members[0].name = 'New active name';
  assert.deepEqual(source, before);
  assert.deepEqual(activateLeadership(source, '2027-01-02').galleryAlbums.map((album) => album.id),
    activated.galleryAlbums.map((album) => album.id));
});

test('activation requires a nonempty distinct valid draft with a regional Ketua Umum', () => {
  assert.throws(() => activateLeadership(document(), '2027-01-01'), /draf/i);
  const empty = withDraft();
  empty.leadership.draft!.members = [];
  assert.throws(() => activateLeadership(empty, '2027-01-01'), /pengurus|anggota|kosong/i);
  assert.throws(() => activateLeadership(withDraft(document(), '2026/2027'), '2027-01-01'), /periode/i);
  const noChair = withDraft();
  noChair.leadership.draft!.members[0].role = 'Sekretaris Umum';
  assert.throws(() => activateLeadership(noChair, '2027-01-01'), /ketua umum/i);
  for (const missing of ['name', 'role', 'unitId'] as const) {
    const incomplete = withDraft();
    incomplete.leadership.draft!.members[0][missing] = '';
    assert.throws(() => activateLeadership(incomplete, '2027-01-01'));
  }
  assert.equal(activateLeadership(withDraft(document(), '2027/2028'), '2027-01-01').members[0].period, '2027/2028');
});

test('duplicate activation and archived period reuse cannot create duplicate albums', () => {
  const activated = activateLeadership(withDraft(), '2027-01-01');
  assert.throws(() => activateLeadership(activated, '2027-01-01'), /draf/i);
  activated.leadership.draft = { period: '2026/2027', members: [member()] };
  assert.throws(() => activateLeadership(activated, '2027-01-01'), /arsip|periode/i);
  const colliding = withDraft();
  colliding.galleryAlbums = activateLeadership(withDraft(), '2027-01-01').galleryAlbums;
  assert.throws(() => activateLeadership(colliding, '2027-01-01'), /arsip|album|periode/i);
});

test('bundled legacy documents normalize and can activate without deleting older division assignments', () => {
  const legacy = normalizeCmsDocument({ members: structuredClone(INITIAL_MEMBERS) });
  assert.doesNotThrow(() => validateManagementChange(legacy, structuredClone(legacy)));
  const activated = activateLeadership(withDraft(legacy), '2027-01-01');
  assert.equal(activated.leadership.archives.reduce((count, archive) => count + archive.members.length, 0), INITIAL_MEMBERS.length);
  assert.ok(activated.leadership.archives.flatMap((archive) => archive.members).some((officer) => officer.divisionId === 'div-pendidikan'));
});

test('only explicit boolean consent can publish an archived photo or portrait', () => {
  const source = withDraft();
  source.members[0].photoConsent = 'false' as unknown as boolean;
  source.members[0].photoUrl = '/private.jpg';
  source.members[0].portraitKey = 'ketua-pria';
  const item = activateLeadership(source, '2027-01-01').galleryAlbums[0].items[0];
  assert.equal(item.imageUrl, undefined);
  assert.equal(item.archivedMember?.portraitKey, undefined);
  assert.equal(item.archivedMember?.photoConsent, false);
});

test('new linked content, organizational parents, and draft labels cannot introduce stale references', () => {
  const previous = document();
  const changes: Array<(doc: CmsDocument) => void> = [
    (doc) => { doc.orgUnits[1].parentUnitId = 'missing-unit'; },
    (doc) => {
      doc.events = [{ ...normalizeCmsDocument({}).events[0], organizerUnit: 'missing-unit' }];
    },
    (doc) => {
      doc.programs = [{ ...normalizeCmsDocument({}).programs[0], executingUnit: 'unit-missing' }];
    },
    (doc) => {
      doc.leadership.draft = { period: '2027-2028', members: [member({
        assignment: 'division', scope: 'komisariat', unitId: 'unit-unpatti', role: 'Anggota', divisionId: 'div-pendidikan', divisionName: 'Divisi Hilang',
      })] };
    },
  ];
  for (const change of changes) {
    const next = structuredClone(previous);
    change(next);
    assert.throws(() => validateManagementChange(previous, next), /referensi|ditemukan/i);
  }
});

test('normalization preserves custom teams when inferring missing team names', () => {
  const source = member({
    assignment: 'regional-team', role: 'Koordinator Media Wilayah', teamId: 'custom-team', teamName: undefined,
  });
  const normalized = normalizeCmsDocument({
    members: [source],
    masterData: { newsCategories: [], eventCategories: [], regionalTeams: [
      { id: 'custom-team', name: 'Dokumentasi', active: true },
      { id: 'media', name: 'Tim Media', active: true },
    ] },
  });
  assert.equal(normalized.members[0].teamId, 'custom-team');
  assert.equal(normalized.members[0].teamName, 'Dokumentasi');
});

test('period aliases share one archive album, prior archives survive later activation, and invalid dates fail', () => {
  const source = withDraft();
  source.members.push(member({ id: 'alias', period: '2026/2027' }));
  const first = activateLeadership(source, '2027-01-01');
  assert.equal(first.galleryAlbums.length, 1);
  assert.equal(first.leadership.archives[0].members.length, 2);
  const second = activateLeadership(withDraft(structuredClone(first), '2028-2029'), '2028-01-01');
  assert.deepEqual(second.leadership.archives[0], first.leadership.archives[0]);
  assert.deepEqual(second.galleryAlbums[0], first.galleryAlbums[0]);
  assert.equal(second.galleryAlbums.length, 2);
  for (const date of ['not-a-date', '2027-02-30', '2027-13-01']) {
    assert.throws(() => activateLeadership(source, date), /tanggal/i);
  }
});

test('new and edited members enforce wilayah team, division, and core boundaries', () => {
  const previous = document();
  const team = previous.masterData.regionalTeams[0];
  for (const invalid of [
    member({ assignment: 'division', role: 'Anggota Divisi', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' }),
    member({ assignment: 'regional-team', role: 'Humas', teamId: team.id, divisionId: 'div-pendidikan' }),
    member({ assignment: 'regional-team', role: 'Humas', teamId: team.id, divisionName: 'Pendidikan' }),
    member({ assignment: 'regional-team', role: 'Humas', teamId: team.id, divisionName: 'Pengurus Inti' }),
    member({ assignment: 'core', divisionName: 'Pendidikan' }),
  ]) {
    const next = structuredClone(previous);
    next.members = [invalid];
    assert.throws(() => validateManagementChange(previous, next), /divisi|inti|wilayah/i);
  }
  const valid = structuredClone(previous);
  valid.members = [
    member({ divisionName: 'Pengurus Inti' }),
    member({ id: 'humas', assignment: 'regional-team', role: 'Humas', teamId: team.id, divisionName: '' }),
    member({ id: 'division', scope: 'komisariat', unitId: 'unit-unpatti', assignment: 'division', role: 'Anggota', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' }),
  ];
  assert.doesNotThrow(() => validateManagementChange(previous, valid));
});

test('legacy wilayah division officers group as regional officers without destructive normalization or invented teams', () => {
  const legacy = member({
    assignment: undefined, role: 'Koordinator Divisi Pendidikan', divisionId: 'div-pendidikan', divisionName: 'Pendidikan',
  });
  assert.equal(resolveMemberAssignment(legacy), 'regional-team');
  assert.equal(memberGroupLabel(legacy), 'Pengurus Wilayah');
  assert.equal(memberGroupLabel({ ...legacy, assignment: 'division' }), 'Pengurus Wilayah');
  const normalized = normalizeCmsDocument({ members: [legacy] });
  const officer = normalized.members[0];
  assert.equal(officer.assignment, 'regional-team');
  assert.equal(officer.teamId, undefined);
  assert.equal(officer.teamName, undefined);
  assert.equal(officer.divisionId, 'div-pendidikan');
  assert.equal(officer.divisionName, 'Pendidikan');
  assert.deepEqual(normalizeCmsDocument(normalized), normalized);
  const unrelated = structuredClone(normalized);
  unrelated.orgUnits[0].description = 'Updated unit information';
  assert.doesNotThrow(() => validateManagementChange(normalized, unrelated));
  unrelated.members[0].name = 'Edited member';
  assert.throws(() => validateManagementChange(normalized, unrelated), /divisi|tim/i);
});

test('unit, division, and team label cascades preserve legacy assignments without bypassing actual member edits', () => {
  const previous = normalizeCmsDocument({
    posts: [], programs: [], events: [], galleryAlbums: [],
    members: [
      member({ assignment: undefined, divisionId: 'div-pendidikan', divisionName: 'Pendidikan' }),
      member({ id: 'old-region', assignment: undefined, role: 'Koordinator Divisi Pendidikan', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' }),
      member({ id: 'old-media', assignment: undefined, role: 'Koordinator Media Wilayah', divisionName: 'Pengurus Inti' }),
    ],
  });
  const next = structuredClone(previous);
  next.orgUnits[0].name = 'GenBI Wilayah Maluku';
  next.orgUnits[0].campus = 'Wilayah';
  next.divisions[0].name = 'Literasi';
  next.masterData.regionalTeams[1].name = 'Dokumentasi';
  for (const officer of next.members) {
    officer.unitName = 'GenBI Wilayah Maluku';
    officer.campus = 'Wilayah';
    if (officer.divisionId === 'div-pendidikan') officer.divisionName = 'Literasi';
    if (officer.teamId === 'team-media') officer.teamName = 'Dokumentasi';
  }
  assert.doesNotThrow(() => validateManagementChange(previous, next));
  next.members[0].bio = 'An actual member edit';
  assert.throws(() => validateManagementChange(previous, next), /inti.*divisi/i);
});

test('agenda accepts an omitted division selection but rejects a nonempty unknown division', () => {
  const previous = document();
  const next = structuredClone(previous);
  next.events = [{ ...normalizeCmsDocument({}).events[0], divisionName: '' }];
  assert.doesNotThrow(() => validateManagementChange(previous, next));
  next.events[0].divisionName = 'Divisi Hilang';
  assert.throws(() => validateManagementChange(previous, next), /divisi/i);
});

test('archived members are self-contained snapshots and do not block deleting unused live masters', () => {
  const source = withDraft();
  const campus = source.orgUnits.find((unit) => unit.id === 'unit-unpatti')!;
  const team = source.masterData.regionalTeams[0];
  source.members = [
    member({ unitId: campus.id, scope: campus.scope, unitName: campus.name, campus: campus.campus,
      assignment: 'division', role: 'Koordinator', divisionId: 'div-pendidikan', divisionName: 'Pendidikan' }),
    member({ id: 'old-team', assignment: 'regional-team', role: 'Humas', teamId: team.id, teamName: team.name }),
  ];
  const previous = activateLeadership(source, '2027-01-01');
  const next = structuredClone(previous);
  next.orgUnits = next.orgUnits.filter((unit) => unit.id !== campus.id);
  next.divisions = next.divisions.filter((division) => division.id !== 'div-pendidikan');
  next.masterData.regionalTeams = [];
  assert.doesNotThrow(() => validateManagementChange(previous, next));
  assert.deepEqual(next.leadership.archives, previous.leadership.archives);
  assert.deepEqual(next.galleryAlbums, previous.galleryAlbums);
});

test('archive captions separate the source name and role with a comma', () => {
  const item = activateLeadership(withDraft(), '2027-01-01').galleryAlbums[0].items[0];
  assert.equal(item.caption, 'Ayu, Ketua Umum · GenBI Maluku (Wilayah)');
});

test('normalized legacy media and wilayah division officers can update only photo fields', () => {
  const previous = normalizeCmsDocument({});
  const before = structuredClone(previous);
  const photoChanges: Partial<MemberOfficer>[] = [
    { photoUrl: '/updated-officer.webp' },
    { photoConsent: false },
    { portraitKey: 'bendahara-hijab' },
    { photoConsent: true, photoUrl: undefined, portraitKey: undefined },
  ];
  for (const id of ['mem-w3b', 'mem-w4']) {
    const original = previous.members.find((officer) => officer.id === id)!;
    assert.equal(original.assignment, 'regional-team');
    assert.ok(original.divisionName);
    for (const changes of photoChanges) {
      const next = structuredClone(previous);
      const index = next.members.findIndex((officer) => officer.id === id);
      next.members[index] = { ...next.members[index], ...changes };
      assert.doesNotThrow(() => validateManagementChange(previous, next), `${id}: ${JSON.stringify(changes)}`);
      assert.equal(next.members[index].divisionId, original.divisionId);
      assert.equal(next.members[index].divisionName, original.divisionName);
    }
  }
  assert.deepEqual(previous, before);
});

test('photo changes do not exempt legacy member identity or assignment mutations from validation', () => {
  const previous = normalizeCmsDocument({});
  const mutations: Partial<MemberOfficer>[] = [
    { name: 'Changed name' },
    { role: 'Changed role' },
    { bio: 'Changed biography' },
    { unitId: 'unit-unpatti', scope: 'komisariat' },
    { assignment: 'division' },
    { assignment: 'core' },
    { teamId: 'different-team' },
    { divisionName: 'Kewirausahaan' },
    { id: 'new-member' },
  ];
  for (const id of ['mem-w3b', 'mem-w4']) {
    for (const changes of mutations) {
      const next = structuredClone(previous);
      const index = next.members.findIndex((officer) => officer.id === id);
      next.members[index] = { ...next.members[index], photoUrl: '/updated-officer.webp', ...changes };
      assert.throws(() => validateManagementChange(previous, next), Error, `${id}: ${JSON.stringify(changes)}`);
    }
  }
});

test('server blocks deleting albums still referenced by an article or event, but allows unused albums', () => {
  const base = normalizeCmsDocument({});
  const postAlbum = base.galleryAlbums.find((album) => album.usedByPostSlug);
  assert.ok(postAlbum);
  const removedPostAlbum = structuredClone(base);
  removedPostAlbum.galleryAlbums = removedPostAlbum.galleryAlbums.filter((album) => album.id !== postAlbum.id);
  assert.throws(() => validateManagementChange(structuredClone(base), removedPostAlbum), /Album galeri/);

  const eventAlbum = base.galleryAlbums.find((album) => !album.usedByPostSlug && album.archivePeriod === undefined);
  assert.ok(eventAlbum);
  base.events[0].documentationAlbumId = eventAlbum.id;
  const removedEventAlbum = structuredClone(base);
  removedEventAlbum.galleryAlbums = removedEventAlbum.galleryAlbums.filter((album) => album.id !== eventAlbum.id);
  assert.throws(() => validateManagementChange(structuredClone(base), removedEventAlbum), /Album galeri/);

  const unused = { ...base.galleryAlbums[0], id: 'album-unused', items: [], usedByPostSlug: undefined };
  const withUnused = structuredClone(base);
  withUnused.galleryAlbums.push(unused);
  const withoutUnused = structuredClone(withUnused);
  withoutUnused.galleryAlbums = withoutUnused.galleryAlbums.filter((album) => album.id !== 'album-unused');
  assert.doesNotThrow(() => validateManagementChange(withUnused, withoutUnused));
});
