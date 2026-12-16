import { hasPermission, type AdminPage, type AdminUserPublic, type PermissionAction } from '../src/utils/accessControl.js';
import { canRolePublish } from '../src/utils/cmsLogic.js';
import type { ScholarshipAnnouncement } from '../src/types.js';

export type ContentDocument = Record<string, unknown>;
export const CONTENT_PAGES: Record<string, AdminPage> = {
  posts: 'berita', programs: 'divisi-program', divisions: 'master', orgUnits: 'master',
  masterData: 'master', events: 'agenda', galleryAlbums: 'media', members: 'pengurus',
  scholarship: 'beasiswa', subscribers: 'pelanggan', auditLogs: 'audit',
  stats: 'dashboard', partners: 'dashboard', leadership: 'kepengurusan',
};
const OBJECT_FIELDS = new Set(['scholarship', 'masterData', 'leadership']);
const PRIVATE_KEYS = new Set(['accounts', 'admin_users', 'users', 'password', 'password_hash', 'subscribers', 'auditLogs']);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function publicValue(value: unknown, member = false): unknown {
  if (Array.isArray(value)) return value.map((item) => publicValue(item, member));
  if (!isRecord(value)) return value;
  const withoutConsent = ((member || 'photoConsent' in value) && value.photoConsent !== true) ||
    (isRecord(value.archivedMember) && value.archivedMember.photoConsent !== true);
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !PRIVATE_KEYS.has(key) && key !== 'draft' &&
      !(withoutConsent &&
        (key === 'photoUrl' || key === 'portraitKey' || key === 'imageUrl')))
    .map(([key, child]) => [
      key,
      (key === 'posts' || key === 'events') && Array.isArray(child)
        ? publicValue(child.filter((item) => isRecord(item) && item.status === 'Published'))
        : publicValue(child, key === 'members' || key === 'archivedMember'),
    ]));
}

export function projectPublicContent(document: ContentDocument): ContentDocument {
  const allowed = Object.fromEntries(Object.entries(document)
    .filter(([key]) => Object.hasOwn(CONTENT_PAGES, key) && !PRIVATE_KEYS.has(key)));
  if (Object.hasOwn(allowed, 'scholarship') &&
      (!isRecord(allowed.scholarship) || allowed.scholarship.status !== 'Published')) {
    allowed.scholarship = {
      id: 'unavailable', batchTitle: '', period: '', startsAt: '', endsAt: '',
      status: 'Archived', quotaInfo: '', officialPortalUrl: '', linkVerificationSource: '',
      announcementSummary: '', eligibleCampuses: [], requirements: [], requiredDocuments: [],
      stages: [], faqs: [],
    } satisfies ScholarshipAnnouncement;
  }
  return publicValue(allowed) as ContentDocument;
}

export function projectAdminContent(document: ContentDocument, user: AdminUserPublic): ContentDocument {
  const permitted = Object.fromEntries(Object.entries(document)
    .filter(([key]) => Object.hasOwn(CONTENT_PAGES, key) && hasPermission(user, CONTENT_PAGES[key], 'view')));
  const needsLookups: AdminPage[] = ['berita', 'divisi-program', 'pengurus', 'agenda', 'kepengurusan'];
  if (needsLookups.some((page) => hasPermission(user, page, 'view'))) {
    const lookups = Object.fromEntries(['orgUnits', 'divisions', 'masterData', 'leadership']
      .filter((key) => Object.hasOwn(document, key)).map((key) => [key, document[key]]));
    return { ...projectPublicContent(lookups), ...permitted };
  }
  return permitted;
}

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!isRecord(a) && !Array.isArray(a) || !isRecord(b) && !Array.isArray(b)) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && same(left[key], right[key]));
}

function entityMap(value: unknown): Map<string, Record<string, unknown>> {
  if (!Array.isArray(value)) throw new Error('400: Daftar tidak valid.');
  const entries = new Map<string, Record<string, unknown>>();
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim() || entries.has(item.id)) {
      throw new Error('400: Setiap entri wajib memiliki ID unik.');
    }
    entries.set(item.id, item);
  }
  return entries;
}

function requiredActions(previous: unknown, next: unknown): Set<PermissionAction> {
  const actions = new Set<PermissionAction>();
  if (same(previous, next)) return actions;
  if (Array.isArray(next)) {
    if (next.every((item) => typeof item === 'string') &&
        Array.isArray(previous) && previous.every((item) => typeof item === 'string')) {
      if (next.length > previous.length) actions.add('create');
      if (next.length < previous.length) actions.add('delete');
      if (next.length === previous.length || previous.some((item) => !next.includes(item)) &&
          next.some((item) => !previous.includes(item))) actions.add('edit');
      return actions;
    }
    const before = entityMap(previous ?? []);
    const after = entityMap(next);
    for (const [id, item] of after) {
      if (!before.has(id)) actions.add('create');
      else if (!same(before.get(id), item)) {
        actions.add('edit');
        const old = before.get(id)!;
        for (const key of Object.keys(item)) {
          const child = item[key];
          const oldChild = old[key];
          if (Array.isArray(child) && Array.isArray(oldChild) &&
              [...child, ...oldChild].every((entry) => isRecord(entry) && typeof entry.id === 'string')) {
            for (const action of requiredActions(oldChild, child)) actions.add(action);
          }
        }
      }
    }
    for (const id of before.keys()) if (!after.has(id)) actions.add('delete');
    if (!actions.size) actions.add('edit');
  } else if (isRecord(next)) {
    if (!isRecord(previous)) actions.add('create');
    else {
      for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
        if (same(previous[key], next[key])) continue;
        if (!(key in next)) actions.add('delete');
        else if (!(key in previous)) actions.add('create');
        else if (Array.isArray(next[key]) || isRecord(next[key])) {
          for (const action of requiredActions(previous[key], next[key])) actions.add(action);
        } else actions.add('edit');
      }
    }
  } else actions.add('edit');
  return actions;
}

function deriveMasterCascades(previous: ContentDocument, changes: ContentDocument): ContentDocument {
  if (!['orgUnits', 'divisions', 'masterData'].some((key) => Object.hasOwn(changes, key))) return previous;
  const masters = { ...previous, ...changes };
  function renamed(before: unknown, after: unknown, campus = false) {
    const old = entityMap(before ?? []);
    return [...entityMap(after ?? []).values()].flatMap((item) => {
      const original = old.get(item.id as string);
      return original && (original.name !== item.name || campus && original.campus !== item.campus)
        ? [{ before: original, after: item }] : [];
    });
  }
  const units = renamed(previous.orgUnits, masters.orgUnits, true);
  const divisions = renamed(previous.divisions, masters.divisions);
  const oldMaster = isRecord(previous.masterData) ? previous.masterData : {};
  const newMaster = isRecord(masters.masterData) ? masters.masterData : {};
  const teams = renamed(oldMaster.regionalTeams, newMaster.regionalTeams);
  function categoryRename(key: string): Map<unknown, unknown> {
    const before = Array.isArray(oldMaster[key]) ? oldMaster[key] as string[] : [];
    const after = Array.isArray(newMaster[key]) ? newMaster[key] as string[] : [];
    const removed = before.filter((name) => !after.includes(name));
    const added = after.filter((name) => !before.includes(name));
    // shortcut: category renames are one-at-a-time without IDs; add stable IDs for batch renames.
    return removed.length === 1 && added.length === 1 ? new Map([[removed[0], added[0]]]) : new Map();
  }
  const newsCategories = categoryRename('newsCategories');
  const eventCategories = categoryRename('eventCategories');
  const rows = (value: unknown) => [...entityMap(value ?? []).values()];
  function memberLabels(member: Record<string, unknown>) {
    const result = { ...member };
    for (const { before, after } of units) if (member.unitId === before.id) {
      result.unitName = after.name;
      result.campus = after.campus;
    }
    for (const { before, after } of divisions) {
      if (member.divisionId === before.id || member.divisionName === before.name) result.divisionName = after.name;
    }
    for (const { before, after } of teams) {
      if (member.teamId === before.id || !member.teamId && member.teamName === before.name) result.teamName = after.name;
    }
    return result;
  }
  const result = { ...previous };
  if (previous.members !== undefined) result.members = rows(previous.members).map(memberLabels);
  if (previous.posts !== undefined) result.posts = rows(previous.posts).map((post) => {
    const result = { ...post };
    for (const { before, after } of units) if (post.unitId === before.id) result.unitLabel = after.name;
    if (newsCategories.has(post.category)) result.category = newsCategories.get(post.category);
    return result;
  });
  if (previous.programs !== undefined) result.programs = rows(previous.programs).map((program) => {
    const result = { ...program };
    for (const { before, after } of units) if (program.executingUnit === before.name) result.executingUnit = after.name;
    for (const { before, after } of divisions) {
      if (program.divisionId === before.id || program.divisionName === before.name) result.divisionName = after.name;
    }
    return result;
  });
  if (previous.events !== undefined) result.events = rows(previous.events).map((event) => {
    const result = { ...event };
    for (const { before, after } of units) if (event.organizerUnit === before.name) result.organizerUnit = after.name;
    for (const { before, after } of divisions) if (event.divisionName === before.name) result.divisionName = after.name;
    if (eventCategories.has(event.category)) result.category = eventCategories.get(event.category);
    return result;
  });
  if (isRecord(previous.leadership) && isRecord(previous.leadership.draft)) {
    result.leadership = {
      ...previous.leadership,
      draft: { ...previous.leadership.draft, members: rows(previous.leadership.draft.members).map(memberLabels) },
    };
  }
  return result;
}

function assertPublishAllowed(key: string, previous: unknown, next: unknown, user: AdminUserPublic): void {
  if (canRolePublish(user.role) || !['posts', 'events', 'scholarship'].includes(key)) return;
  if (key === 'scholarship') {
    if (isRecord(next) && next.status === 'Published' && !same(previous, next)) throw new Error('403: Peran tidak dapat menerbitkan konten.');
  } else {
    const before = entityMap(previous ?? []);
    for (const item of entityMap(next).values()) {
      if (item.status === 'Published' && !same(before.get(item.id as string), item)) throw new Error('403: Peran tidak dapat menerbitkan konten.');
    }
  }
}

export function applyContentChanges(
  previous: ContentDocument, changes: unknown, user: AdminUserPublic,
): ContentDocument {
  if (!isRecord(changes) || !Object.keys(changes).length) throw new Error('400: Perubahan wajib diisi.');
  for (const [key, next] of Object.entries(changes)) {
    if (!Object.hasOwn(CONTENT_PAGES, key) || key === 'auditLogs') throw new Error('400: Kolom tidak dapat diubah.');
    if (OBJECT_FIELDS.has(key)) {
      if (!isRecord(next)) throw new Error('400: Objek tidak valid.');
    } else entityMap(next);
    if (key === 'leadership') {
      const before = isRecord(previous.leadership) ? previous.leadership : {};
      const after = next as Record<string, unknown>;
      for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (field !== 'draft' && !same(before[field], after[field])) {
          throw new Error('400: Aktivasi kepengurusan wajib melalui operasi server.');
        }
      }
    }
  }
  // Authorize master edits before deriving any cross-page label changes from them.
  for (const [key, next] of Object.entries(changes)) if (CONTENT_PAGES[key] === 'master') {
    if (!hasPermission(user, 'master', 'view')) throw new Error('403: Tidak memiliki izin.');
    for (const action of requiredActions(previous[key], next)) {
      if (!hasPermission(user, 'master', action)) throw new Error('403: Tidak memiliki izin.');
    }
  }
  const canonical = deriveMasterCascades(previous, changes);
  for (const [key, next] of Object.entries(changes)) {
    const page = CONTENT_PAGES[key];
    if (!same(previous[key], canonical[key]) && same(next, canonical[key])) continue;
    if (!hasPermission(user, page, 'view')) throw new Error('403: Tidak memiliki izin.');
    const actions = key === 'scholarship'
      ? new Set<PermissionAction>(same(canonical[key], next) ? [] : ['edit'])
      : requiredActions(canonical[key], next);
    for (const action of actions) {
      if (!hasPermission(user, page, action)) throw new Error('403: Tidak memiliki izin.');
    }
    assertPublishAllowed(key, canonical[key], next, user);
  }
  return { ...canonical, ...changes };
}

const SHAPES: Record<string, { strings: string; booleans?: string; numbers?: string; lists?: string }> = {
  posts: { strings: 'id title slug summary category author authorRole publishedAt status unitId unitLabel imageCaption imageTheme', booleans: 'featured', numbers: 'readTimeMinutes', lists: 'content' },
  programs: { strings: 'id title slug divisionId divisionName summary objective impactMetric impactPeriod executingUnit status', booleans: 'verifiedImpact featured', lists: 'additionalThemes' },
  divisions: { strings: 'id code name summary', booleans: 'active', numbers: 'order' },
  orgUnits: { strings: 'id scope name description period publicContactHandle', booleans: 'active structureReady' },
  events: { strings: 'id title slug date endDate timeRange location organizerUnit divisionName category registrationUrl summary status', booleans: 'registrationOpen' },
  galleryAlbums: { strings: 'id title category date location photographer description visualTheme' },
  galleryItems: { strings: 'id title caption mediaType durationOrResolution visualTheme' },
  members: { strings: 'id unitId scope unitName name role major period bio', booleans: 'photoConsent' },
  scholarship: { strings: 'id batchTitle period startsAt endsAt status quotaInfo officialPortalUrl linkVerificationSource announcementSummary', lists: 'eligibleCampuses requirements requiredDocuments' },
  partners: { strings: 'id name collaborationType summary period logoKey', booleans: 'verifiedPermission' },
  stats: { strings: 'id label value period source', booleans: 'verified' },
  subscribers: { strings: 'id email subscribedAt source status' },
  regionalTeams: { strings: 'id name', booleans: 'active' },
  socialChannels: { strings: 'platform handle' },
  archivedMember: { strings: 'name role unitName', booleans: 'photoConsent' },
  scholarshipStages: { strings: 'stepNumber title dateRange description' },
  scholarshipFaqs: { strings: 'question answer' },
};
const OPTIONAL_STRINGS = 'photoUrl imageUrl portraitKey divisionId divisionName teamId teamName jargon documentationAlbumId archivePeriod usedByPostSlug'.split(' ');

function validateEntityShape(key: string, value: unknown): void {
  if (!isRecord(value)) throw new Error('400: Bentuk data tidak valid.');
  const spec = SHAPES[key];
  for (const [kind, fields] of Object.entries(spec)) {
    for (const field of fields.split(' ')) {
      const data = value[field];
      const valid = kind === 'strings' ? typeof data === 'string'
        : kind === 'booleans' ? typeof data === 'boolean'
        : kind === 'numbers' ? typeof data === 'number' && Number.isFinite(data)
        : Array.isArray(data) && data.every((item) => typeof item === 'string');
      if (!valid) throw new Error('400: Bentuk data tidak valid.');
    }
  }
  for (const field of OPTIONAL_STRINGS) {
    if (value[field] !== undefined && typeof value[field] !== 'string') throw new Error('400: Kolom teks tidak valid.');
  }
  if (value.campus !== undefined && value.campus !== null && typeof value.campus !== 'string') {
    throw new Error('400: Kampus tidak valid.');
  }
  if (['posts', 'events', 'scholarship'].includes(key) &&
      !['Draft', 'In Review', 'Scheduled', 'Published', 'Archived', 'Rejected'].includes(value.status as string)) {
    throw new Error('400: Status publikasi tidak valid.');
  }
  if (key === 'galleryAlbums') {
    entityMap(value.items);
    for (const item of value.items as unknown[]) validateEntityShape('galleryItems', item);
  }
  if (key === 'galleryItems' && value.archivedMember !== undefined) validateEntityShape('archivedMember', value.archivedMember);
  if (key === 'orgUnits') {
    if (!['wilayah', 'komisariat'].includes(value.scope as string) || !Array.isArray(value.socialChannels) ||
        value.campus !== null && typeof value.campus !== 'string') throw new Error('400: Data unit tidak valid.');
    for (const channel of value.socialChannels) validateEntityShape('socialChannels', channel);
  }
  if (key === 'socialChannels' && (!['Gmail', 'Instagram', 'YouTube'].includes(value.platform as string) ||
      value.url !== null && typeof value.url !== 'string')) throw new Error('400: Kanal sosial tidak valid.');
  if (key === 'events') {
    const validDate = (date: unknown) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    if (!validDate(value.date) || !validDate(value.endDate) || (value.endDate as string) < (value.date as string)) {
      throw new Error('400: Tanggal agenda tidak valid atau tanggal akhir mendahului tanggal mulai.');
    }
  }
  if (key === 'scholarship') {
    if (!Array.isArray(value.stages) || !Array.isArray(value.faqs)) throw new Error('400: Tahapan beasiswa tidak valid.');
    for (const stage of value.stages) validateEntityShape('scholarshipStages', stage);
    for (const faq of value.faqs) validateEntityShape('scholarshipFaqs', faq);
  }
}

export function validateContentShape(changes: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(changes)) {
    if (Object.hasOwn(SHAPES, key)) {
      if (key === 'scholarship') validateEntityShape(key, value);
      else {
        entityMap(value);
        for (const item of value as unknown[]) validateEntityShape(key, item);
      }
    } else if (key === 'masterData') {
      if (!isRecord(value) || !Array.isArray(value.newsCategories) || !Array.isArray(value.eventCategories) ||
          [...value.newsCategories, ...value.eventCategories].some((name) => typeof name !== 'string')) {
        throw new Error('400: Master data tidak valid.');
      }
      entityMap(value.regionalTeams);
      for (const team of value.regionalTeams as unknown[]) validateEntityShape('regionalTeams', team);
    } else if (key === 'leadership') {
      if (!isRecord(value) || typeof value.activePeriod !== 'string' || !Array.isArray(value.archives)) {
        throw new Error('400: Kepengurusan tidak valid.');
      }
      if (value.draft !== undefined) {
        if (!isRecord(value.draft) || typeof value.draft.period !== 'string') throw new Error('400: Draf tidak valid.');
        entityMap(value.draft.members);
        for (const member of value.draft.members as unknown[]) validateEntityShape('members', member);
      }
    }
  }
}

export interface QueryExecutor {
  query(text: string, args: unknown[]): Promise<any[]>;
}

export async function saveContentVersion(sql: QueryExecutor, data: ContentDocument, version: string | null): Promise<string> {
  const rows = version === null
    ? await sql.query(
      `INSERT INTO site_content (id, data) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO NOTHING RETURNING updated_at::text AS version`,
      [JSON.stringify(data)],
    )
    : await sql.query(
      `UPDATE site_content SET data = $1::jsonb WHERE id = 1 AND updated_at::text = $2
       RETURNING updated_at::text AS version`,
      [JSON.stringify(data), version],
    );
  if (!rows.length) throw new Error('409: Konten telah berubah. Muat ulang sebelum menyimpan.');
  return rows[0].version;
}

export function apiError(error: unknown): { status: number; error: string } {
  const match = error instanceof Error && /^(400|403|404|409): (.+)$/.exec(error.message);
  return match ? { status: Number(match[1]), error: match[2] } : { status: 502, error: 'Layanan data tidak tersedia.' };
}
