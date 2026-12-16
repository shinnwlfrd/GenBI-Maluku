import assert from 'node:assert/strict';
import test from 'node:test';
import content, { prepareContentWrite } from '../../api/content.js';
import * as contentApi from '../../api/content.js';
import adminContent from '../../api/admin/content.js';
import adminUsers from '../../api/admin/users.js';
import { normalizeCmsDocument } from '../../src/utils/adminManagement.js';
import { bootstrapUser } from '../../api/_session.js';
import { projectPublicContent } from '../../api/_content.js';

function response() {
  return {
    code: 200, body: null as any, headers: {} as Record<string, string>,
    setHeader(name: string, value: string) { this.headers[name] = value; },
    status(code: number) { this.code = code; return this; },
    json(body: unknown) { this.body = body; return this; },
  };
}

test('public GET fallback is privacy filtered and private endpoints require authentication', async () => {
  delete process.env.DATABASE_URL;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.SESSION_SECRET;
  const res = response();
  await content({ method: 'GET' }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.source, 'bundled');
  assert.equal(res.body.data.posts.some((post: any) => post.status !== 'Published'), false);
  assert.equal('subscribers' in res.body.data, false);
  assert.equal('auditLogs' in res.body.data, false);
  for (const handler of [adminContent, adminUsers]) {
    const privateRes = response();
    await handler({ method: 'GET' }, privateRes);
    assert.equal(privateRes.code, 401);
    assert.equal(privateRes.headers['Cache-Control'], 'no-store');
  }
  const crossOrigin = response();
  await content({ method: 'POST', headers: { origin: 'https://evil.example', host: 'genbi.example' } }, crossOrigin);
  assert.equal(crossOrigin.code, 403);
});

test('whole-document, missing-version and mixed operation saves are rejected', () => {
  const previous = normalizeCmsDocument({});
  const root = bootstrapUser();
  assert.throws(() => prepareContentWrite({ ...previous }, { data: previous, version: null }, root, '2027-01-01'), /400/);
  assert.throws(() => prepareContentWrite({ ...previous }, { changes: { stats: [] } }, root, '2027-01-01'), /400/);
  assert.throws(() => prepareContentWrite({ ...previous }, { operation: 'activateLeadership', changes: {}, version: null }, root, '2027-01-01'), /400/);
});

test('normal save invokes management validation and preserves unrelated fields', () => {
  const previous = normalizeCmsDocument({});
  const root = bootstrapUser();
  const next = prepareContentWrite({ ...previous, privateLegacy: { keep: true } }, {
    changes: { stats: [] }, version: 'opaque-version',
  }, root, '2027-01-01');
  assert.deepEqual(next.stats, []);
  assert.deepEqual(next.privateLegacy, { keep: true });
  assert.throws(() => prepareContentWrite({ ...previous }, {
    changes: { orgUnits: [] }, version: 'opaque-version',
  }, root, '2027-01-01'), /400/);
});

test('leadership-only permission authorizes server-derived rollover, but never arbitrary cross-page changes', () => {
  const previous = normalizeCmsDocument({});
  const member = { ...previous.members[0], id: 'new-chair', role: 'Ketua Umum', assignment: 'core' as const };
  delete member.divisionId;
  previous.leadership.draft = { period: '2030-2031', members: [member] };
  const manager = {
    id: 'manager', username: 'manager', name: 'Manager', role: 'Editor' as const, active: true,
    permissions: { kepengurusan: ['view', 'edit'] as ('view' | 'edit')[] },
  };
  const next = prepareContentWrite({ ...previous }, { operation: 'activateLeadership', version: null }, manager, '2027-01-01') as any;
  assert.equal(next.leadership.activePeriod, '2030-2031');
  assert.equal(next.members[0].id, 'new-chair');
  assert.equal(next.leadership.draft, undefined);
  assert.ok(next.galleryAlbums.length > previous.galleryAlbums.length);
  assert.ok(next.orgUnits.every((unit: any) => unit.period === '2030-2031'));
  assert.deepEqual(next.posts, previous.posts);
  assert.equal(previous.leadership.activePeriod, '2026–2027');
  const published = projectPublicContent(next) as any;
  assert.equal('draft' in published.leadership, false);
  assert.throws(() => prepareContentWrite({ ...previous }, { changes: { members: [] }, version: null }, manager, '2027-01-01'), /403/);
  assert.throws(() => prepareContentWrite({ ...previous }, { operation: 'activateLeadership', version: null }, { ...manager, permissions: {} }, '2027-01-01'), /403/);
});

test('basic CMS boundary shapes reject payloads that would corrupt public rendering', () => {
  const previous = normalizeCmsDocument({});
  const root = bootstrapUser();
  for (const changes of [
    { posts: [{ ...previous.posts[0], content: 'not-an-array' }] },
    { scholarship: null },
    { galleryAlbums: [{ ...previous.galleryAlbums[0], items: null }] },
    { events: [{ ...previous.events[0], status: 'not-a-status' }] },
    { members: [{ ...previous.members[0], photoConsent: 'yes' }] },
    { members: [{ ...previous.members[0], photoUrl: {} }] },
    { orgUnits: [{ ...previous.orgUnits[0], id: 'new-unit', scope: 'unknown' }] },
    { orgUnits: [{ ...previous.orgUnits[0], socialChannels: [null] }] },
  ]) {
    assert.throws(() => prepareContentWrite({ ...previous }, { changes, version: null }, root, '2027-01-01'), /400/);
  }
});

test('POST handler rejects forged leadership state and private keys before issuing SQL', async () => {
  const previous = normalizeCmsDocument({});
  const handler = contentApi.createContentHandler({
    getUser: async () => bootstrapUser(),
    read: async () => ({ source: 'neon' as const, data: { ...previous }, version: 'exact version' }),
    sql: { async query() { assert.fail('Invalid changes must not reach SQL'); } },
  });
  for (const body of [
    { changes: { leadership: { ...previous.leadership, archives: [{ members: [] }] } }, version: 'exact version' },
    { changes: { accounts: [] }, version: 'exact version' },
    { data: previous, version: 'exact version' },
    { operation: 'activateLeadership', changes: { members: [] }, version: 'exact version' },
  ]) {
    const res = response();
    await handler({ method: 'POST', body }, res);
    assert.equal(res.code, 400);
    assert.equal(res.headers['Cache-Control'], 'no-store');
  }
});

test('POST handler preserves unrelated content, owns audit entries and uses exact-text CAS', async () => {
  const previous = normalizeCmsDocument({});
  let saved: any;
  const handler = contentApi.createContentHandler({
    getUser: async () => bootstrapUser(),
    read: async () => ({ source: 'neon' as const, data: { ...previous, privateLegacy: 'preserve' }, version: '2026-12-17 01:02:03.123456+00' }),
    sql: {
      async query(text, args) {
        assert.match(text, /updated_at::text\s*=\s*\$2/);
        assert.equal(args[1], '2026-12-17 01:02:03.123456+00');
        saved = JSON.parse(args[0] as string);
        return [{ version: '2026-12-17 01:02:03.123457+00' }];
      },
    },
  });
  const res = response();
  await handler({ method: 'POST', body: { changes: { stats: [] }, version: '2026-12-17 01:02:03.123456+00' } }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body.version, '2026-12-17 01:02:03.123457+00');
  assert.equal(saved.privateLegacy, 'preserve');
  assert.deepEqual(saved.stats, []);
  assert.equal(saved.auditLogs.at(-1).actor, 'Super Admin');
  assert.equal('privateLegacy' in res.body.data, false);
});

test('POST handler reports CAS conflicts and database failures without a fallback success', async () => {
  const previous = normalizeCmsDocument({});
  for (const failure of ['conflict', 'database']) {
    const handler = contentApi.createContentHandler({
      getUser: async () => bootstrapUser(),
      read: async () => ({ source: 'neon' as const, data: { ...previous }, version: 'before' }),
      sql: {
        async query() {
          if (failure === 'database') throw new Error('secret database connection details');
          return [];
        },
      },
    });
    const res = response();
    await handler({ method: 'POST', body: { changes: { stats: [] }, version: 'before' } }, res);
    assert.equal(res.code, failure === 'conflict' ? 409 : 502);
    assert.equal('saved' in res.body, false);
    assert.equal(JSON.stringify(res.body).includes('secret'), false);
  }
});

test('public handler never changes projection when an administrator cookie is present', async () => {
  const previous = normalizeCmsDocument({});
  const handler = contentApi.createContentHandler({
    getUser: async () => { assert.fail('Public GET must not consult authentication'); },
    read: async () => ({
      source: 'neon' as const, version: 'private-version',
      data: { ...previous, accounts: [{ password_hash: 'private' }], unknownPrivate: 'private' },
    }),
  });
  const res = response();
  await handler({ method: 'GET', headers: { cookie: 'genbi_admin=anything' } }, res);
  assert.equal(res.code, 200);
  assert.match(res.headers['Cache-Control'], /^public,/);
  assert.equal('accounts' in res.body.data, false);
  assert.equal('unknownPrivate' in res.body.data, false);
  assert.equal('subscribers' in res.body.data, false);
  assert.equal('auditLogs' in res.body.data, false);
});
