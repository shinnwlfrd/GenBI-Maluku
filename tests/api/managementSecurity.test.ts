import assert from 'node:assert/strict';
import test from 'node:test';
import { applyContentChanges, projectPublicContent } from '../../api/_content.js';
import { prepareContentWrite } from '../../api/content.js';
import { normalizeCmsDocument } from '../../src/utils/adminManagement.js';

const manager = {
  id: 'master-editor', username: 'master-editor', name: 'Master Editor', role: 'Author' as const,
  active: true, permissions: { master: ['view', 'edit'] as ('view' | 'edit')[] },
};

function fixture() {
  const doc = normalizeCmsDocument({});
  const unit = doc.orgUnits.find((unit) => unit.id === 'unit-unpatti')!;
  doc.posts = [{ ...doc.posts[0], unitId: unit.id, unitLabel: unit.name }];
  doc.events = [{ ...doc.events[0], organizerUnit: unit.name, divisionName: 'Pendidikan' }];
  doc.programs = [{ ...doc.programs[0], executingUnit: unit.name }];
  doc.members = [{
    ...doc.members[0], unitId: unit.id, unitName: unit.name, scope: 'komisariat',
    campus: unit.campus, assignment: 'division', divisionId: 'div-pendidikan', divisionName: 'Pendidikan',
    role: 'Koordinator Divisi Pendidikan',
  }];
  doc.leadership.draft = { period: '2030-2031', members: structuredClone(doc.members) };
  doc.leadership.archives = [{
    period: '2020-2021', albumId: 'historic-album', members: structuredClone(doc.members),
  }];
  return doc;
}

test('master-only unit rename derives dependent labels and campus without touching archives', () => {
  const previous = fixture();
  const next = prepareContentWrite({ ...previous }, {
    changes: {
      orgUnits: previous.orgUnits.map((unit) => unit.id === 'unit-unpatti'
        ? { ...unit, name: 'Komisariat Baru', campus: 'Kampus Baru' } : unit),
    },
    version: null,
  }, manager, '2027-01-01') as any;
  assert.equal(next.members[0].unitName, 'Komisariat Baru');
  assert.equal(next.members[0].campus, 'Kampus Baru');
  assert.equal(next.posts[0].unitLabel, 'Komisariat Baru');
  assert.equal(next.events[0].organizerUnit, 'Komisariat Baru');
  assert.equal(next.programs[0].executingUnit, 'Komisariat Baru');
  assert.equal(next.leadership.draft.members[0].unitName, 'Komisariat Baru');
  assert.deepEqual(next.leadership.archives, previous.leadership.archives);
  assert.equal(previous.members[0].unitName, 'Komisariat Universitas Pattimura');
});

test('master-only division rename accepts an exact client cascade but not extra member or status edits', () => {
  const previous = fixture();
  const changes = {
    divisions: previous.divisions.map((division) => division.id === 'div-pendidikan'
      ? { ...division, name: 'Edukasi' } : division),
    members: previous.members.map((member) => ({ ...member, divisionName: 'Edukasi' })),
    programs: previous.programs.map((program) => ({ ...program, divisionName: 'Edukasi' })),
    events: previous.events.map((event) => ({ ...event, divisionName: 'Edukasi' })),
    leadership: {
      ...previous.leadership,
      draft: { ...previous.leadership.draft!, members: previous.leadership.draft!.members.map((member) => ({ ...member, divisionName: 'Edukasi' })) },
    },
  };
  const next = prepareContentWrite({ ...previous }, { changes, version: null }, manager, '2027-01-01') as any;
  assert.equal(next.members[0].divisionName, 'Edukasi');
  assert.equal(next.programs[0].divisionName, 'Edukasi');
  assert.equal(next.events[0].divisionName, 'Edukasi');
  assert.equal(next.leadership.draft.members[0].divisionName, 'Edukasi');
  assert.throws(() => applyContentChanges({ ...previous }, {
    ...changes, members: [{ ...changes.members[0], name: 'Injected name' }],
  }, manager), /403/);
  assert.throws(() => applyContentChanges({ ...previous }, {
    ...changes, events: [{ ...changes.events[0], status: 'Draft' }],
  }, manager), /403/);
  assert.throws(() => applyContentChanges({ ...previous }, {
    ...changes, leadership: { ...changes.leadership, archives: [] },
  }, manager), /400/);
});

test('master-only category and team renames derive only their canonical consumers', () => {
  const previous = fixture();
  const team = previous.masterData.regionalTeams[0];
  const unit = previous.orgUnits.find((unit) => unit.scope === 'wilayah')!;
  previous.members = [{
    ...previous.members[0], unitId: unit.id, unitName: unit.name, scope: 'wilayah', campus: null,
    assignment: 'regional-team', divisionId: undefined, divisionName: undefined,
    teamId: team.id, teamName: team.name,
  }];
  delete previous.leadership.draft;
  const next = prepareContentWrite({ ...previous }, {
    changes: {
      masterData: {
        ...previous.masterData,
        newsCategories: previous.masterData.newsCategories.map((name) => name === 'Pendidikan' ? 'Edukasi Berita' : name),
        eventCategories: previous.masterData.eventCategories.map((name) => name === 'Pengumuman' ? 'Info Agenda' : name),
        regionalTeams: previous.masterData.regionalTeams.map((item) => item.id === team.id ? { ...item, name: 'Hubungan Publik' } : item),
      },
    },
    version: null,
  }, manager, '2027-01-01') as any;
  assert.equal(next.posts[0].category, 'Edukasi Berita');
  assert.equal(next.events[0].category, 'Info Agenda');
  assert.equal(next.members[0].teamName, 'Hubungan Publik');
  assert.equal(next.posts[0].status, 'Published');
  assert.deepEqual(next.leadership.archives, previous.leadership.archives);
});

test('fake, unauthorized or unrelated master changes cannot authorize dependent content edits', () => {
  const previous = fixture();
  const renamed = previous.divisions.map((division) => division.id === 'div-pendidikan' ? { ...division, name: 'Edukasi' } : division);
  assert.throws(() => applyContentChanges({ ...previous }, {
    divisions: renamed,
    members: [],
  }, manager), /403/);
  assert.throws(() => applyContentChanges({ ...previous }, {
    divisions: renamed,
  }, { ...manager, permissions: {} }), /403/);
  assert.throws(() => applyContentChanges({ ...previous }, {
    divisions: previous.divisions,
    members: [{ ...previous.members[0], divisionName: 'Edukasi' }],
  }, manager), /403/);
  assert.throws(() => applyContentChanges({ ...previous }, {
    divisions: renamed,
    posts: [{ ...previous.posts[0], title: 'Injected title' }],
  }, manager), /403/);
  assert.throws(() => prepareContentWrite({ ...previous }, {
    changes: { orgUnits: previous.orgUnits.map((unit) => unit.id === 'unit-unpatti'
      ? { ...unit, campus: { unknown: 'not a label' } } : unit) },
    version: null,
  }, manager, '2027-01-01'), /400/);
});

test('publishing requires a publishing role as well as the page action grant', () => {
  const previous = fixture();
  previous.posts[0].status = 'Draft';
  previous.events[0].status = 'Draft';
  previous.scholarship.status = 'Draft';
  const author = {
    ...manager,
    permissions: {
      berita: ['view', 'create', 'edit'] as ('view' | 'create' | 'edit')[],
      agenda: ['view', 'create', 'edit'] as ('view' | 'create' | 'edit')[],
      beasiswa: ['view', 'edit'] as ('view' | 'edit')[],
    },
  };
  for (const changes of [
    { posts: [{ ...previous.posts[0], status: 'Published' }] },
    { posts: [...previous.posts, { ...previous.posts[0], id: 'new-post', status: 'Published' }] },
    { events: [{ ...previous.events[0], status: 'Published' }] },
    { scholarship: { ...previous.scholarship, status: 'Published' } },
  ]) {
    assert.throws(() => applyContentChanges({ ...previous }, changes, author), /403/);
    assert.doesNotThrow(() => applyContentChanges({ ...previous }, changes, { ...author, role: 'Editor' }));
  }
  const published = fixture();
  assert.throws(() => applyContentChanges({ ...published }, {
    posts: [{ ...published.posts[0], title: 'Live content change' }],
  }, author), /403/);
});

test('event boundary validates real ISO dates and disallows an end date before its start', () => {
  const previous = fixture();
  const editor = { ...manager, role: 'Editor' as const, permissions: { agenda: ['view', 'edit'] as ('view' | 'edit')[] } };
  for (const [date, endDate] of [
    ['2027-01-02', '2027-01-01'], ['2027-02-30', '2027-03-01'],
    ['not-a-date', '2027-01-02'], ['2027-01-01', '2027-13-01'],
  ]) {
    assert.throws(() => prepareContentWrite({ ...previous }, {
      changes: { events: [{ ...previous.events[0], date, endDate }] }, version: null,
    }, editor, '2027-01-01'), /400/);
  }
  assert.doesNotThrow(() => prepareContentWrite({ ...previous }, {
    changes: { events: [{ ...previous.events[0], date: '2028-02-29', endDate: '2028-02-29' }] }, version: null,
  }, editor, '2027-01-01'));
});

test('unpublished scholarship content is replaced with a complete unavailable public object', () => {
  const previous = fixture();
  previous.scholarship.status = 'Draft';
  const author = { ...manager, permissions: { beasiswa: ['view', 'edit'] as ('view' | 'edit')[] } };
  const next = prepareContentWrite({ ...previous }, {
    changes: { scholarship: { ...previous.scholarship, announcementSummary: 'Secret unpublished update' } },
    version: null,
  }, author, '2027-01-01');
  const unavailable = {
    id: 'unavailable', batchTitle: '', period: '', startsAt: '', endsAt: '',
    status: 'Archived', quotaInfo: '', officialPortalUrl: '', linkVerificationSource: '',
    announcementSummary: '', eligibleCampuses: [], requirements: [], requiredDocuments: [],
    stages: [], faqs: [],
  };
  for (const status of ['Draft', 'In Review', 'Scheduled', 'Archived', 'Rejected']) {
    const scholarship = { ...(next.scholarship as object), status, privateUnknown: 'never-public' };
    assert.deepEqual(projectPublicContent({ scholarship }).scholarship, unavailable);
  }
  const published = { ...previous.scholarship, status: 'Published' };
  assert.deepEqual(projectPublicContent({ scholarship: published }).scholarship, published);
});
