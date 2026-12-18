import type {
  AuditLogEntry, DivisionItem, EventItem, GalleryAlbum, ImpactStat,
  MemberOfficer, NewsletterSubscriber, OrganizationUnit, PartnerItem,
  PostItem, ProgramItem, ScholarshipAnnouncement,
} from '../types';
import {
  INITIAL_AUDIT_LOGS, INITIAL_DIVISIONS, INITIAL_EVENTS, INITIAL_GALLERY_ALBUMS,
  INITIAL_IMPACT_STATS, INITIAL_MEMBERS, INITIAL_NEWSLETTER_SUBSCRIBERS,
  INITIAL_ORG_UNITS, INITIAL_PARTNERS, INITIAL_POSTS, INITIAL_PROGRAMS,
  INITIAL_SCHOLARSHIP,
} from './cmsLogic.js';

export interface MasterData {
  newsCategories: string[];
  eventCategories: string[];
  regionalTeams: { id: string; name: string; active: boolean }[];
}

export interface LeadershipDraft {
  period: string;
  members: MemberOfficer[];
}

export interface LeadershipArchive {
  period: string;
  members: MemberOfficer[];
  albumId: string;
}

export interface LeadershipState {
  activePeriod: string;
  draft?: LeadershipDraft;
  archives: LeadershipArchive[];
}

export interface CmsDocument {
  posts: PostItem[];
  programs: ProgramItem[];
  divisions: DivisionItem[];
  orgUnits: OrganizationUnit[];
  events: EventItem[];
  galleryAlbums: GalleryAlbum[];
  members: MemberOfficer[];
  scholarship: ScholarshipAnnouncement;
  partners: PartnerItem[];
  auditLogs: AuditLogEntry[];
  stats: ImpactStat[];
  subscribers: NewsletterSubscriber[];
  masterData: MasterData;
  leadership: LeadershipState;
}

const DEFAULT_TEAMS: MasterData['regionalTeams'] = [
  { id: 'team-kehumasan', name: 'Kehumasan', active: true },
  { id: 'team-media', name: 'Tim Media', active: true },
];
const DEFAULT_CATEGORIES = [...INITIAL_DIVISIONS.map((division) => division.name), 'Sosial', 'Pengumuman', 'Kebanksentralan'];

function legacyTeamName(member: MemberOfficer): string | undefined {
  if (member.scope !== 'wilayah') return undefined;
  if (/\b(humas|kehumasan)\b/i.test(member.role)) return 'Kehumasan';
  if (/\bmedia\b/i.test(member.role)) return 'Tim Media';
  return undefined;
}

export function resolveMemberAssignment(member: MemberOfficer): 'core' | 'division' | 'regional-team' {
  if (member.assignment !== undefined) return member.assignment;
  if (member.teamId || member.teamName || legacyTeamName(member)) return 'regional-team';
  if (member.divisionName === 'Pengurus Inti' || /^(ketua umum\b|wakil\b|sekretaris\b|bendahara\b)/i.test(member.role.trim())) {
    return 'core';
  }
  return member.scope === 'wilayah' ? 'regional-team' : 'division';
}

export function memberGroupLabel(member: MemberOfficer): string {
  const assignment = resolveMemberAssignment(member);
  if (assignment === 'core') return 'Pengurus Inti';
  if (member.scope === 'wilayah') return member.teamName || legacyTeamName(member) || 'Pengurus Wilayah';
  if (assignment === 'regional-team') return member.teamName || legacyTeamName(member) || 'Tim Wilayah';
  return member.divisionName || 'Divisi';
}

function periodKey(period: string): string {
  return period.trim().replace(/[–—/]/g, '-').replace(/\s/g, '');
}

function validatePeriod(period: string): void {
  const match = typeof period === 'string' && /^(\d{4})-(\d{4})$/.exec(periodKey(period));
  if (!match || Number(match[1]) === 0 || Number(match[2]) <= Number(match[1])) {
    throw new Error('Periode wajib berupa dua tahun berurutan maju, misalnya 2027-2028.');
  }
}

export function normalizeCmsDocument(input: Partial<CmsDocument>): CmsDocument {
  const defaults = {
    posts: INITIAL_POSTS, programs: INITIAL_PROGRAMS, divisions: INITIAL_DIVISIONS,
    orgUnits: INITIAL_ORG_UNITS, events: INITIAL_EVENTS, galleryAlbums: INITIAL_GALLERY_ALBUMS,
    members: INITIAL_MEMBERS, scholarship: INITIAL_SCHOLARSHIP, partners: INITIAL_PARTNERS,
    auditLogs: INITIAL_AUDIT_LOGS, stats: INITIAL_IMPACT_STATS, subscribers: INITIAL_NEWSLETTER_SUBSCRIBERS,
  };
  const content = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [
    key, input[key as keyof typeof defaults] === undefined ? fallback : input[key as keyof typeof defaults],
  ])) as typeof defaults;
  const mostRecentPeriod = content.members.map((member) => member.period).filter(Boolean)
    .sort((a, b) => periodKey(b).localeCompare(periodKey(a)))[0]
    || content.orgUnits[0]?.period || INITIAL_ORG_UNITS[0].period;
  const masterData: MasterData = {
    newsCategories: input.masterData?.newsCategories === undefined
      ? [...new Set([...DEFAULT_CATEGORIES, ...content.posts.map((post) => post.category)])]
      : input.masterData.newsCategories,
    eventCategories: input.masterData?.eventCategories === undefined
      ? [...new Set([...DEFAULT_CATEGORIES, ...content.events.map((event) => event.category)])]
      : input.masterData.eventCategories,
    regionalTeams: input.masterData?.regionalTeams === undefined ? DEFAULT_TEAMS : input.masterData.regionalTeams,
  };
  function normalizeMember(member: MemberOfficer): MemberOfficer {
    const assignment = resolveMemberAssignment(member);
    const team = assignment === 'regional-team'
      ? masterData.regionalTeams.find((item) => member.teamId !== undefined
        ? item.id === member.teamId
        : item.name === (member.teamName ?? legacyTeamName(member)))
      : undefined;
    return {
      ...member,
      assignment,
      ...(team && member.teamId === undefined ? { teamId: team.id } : {}),
      ...(team && member.teamName === undefined ? { teamName: team.name } : {}),
    };
  }
  return structuredClone({
    ...content,
    members: content.members.map(normalizeMember),
    masterData,
    leadership: {
      activePeriod: input.leadership?.activePeriod === undefined ? mostRecentPeriod : input.leadership.activePeriod,
      ...(input.leadership?.draft === undefined ? {} : {
        draft: { ...input.leadership.draft, members: input.leadership.draft.members.map(normalizeMember) },
      }),
      archives: input.leadership?.archives === undefined ? [] : input.leadership.archives,
    },
  });
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function uniqueNames(names: string[], label: string): void {
  const seen = new Set<string>();
  for (const name of names) {
    if (!text(name)) throw new Error(`Nama ${label} tidak boleh kosong.`);
    const key = name.trim().toLocaleLowerCase('id');
    if (seen.has(key)) throw new Error(`Nama ${label} harus unik.`);
    seen.add(key);
  }
}

function uniqueIds(items: { id: string }[], label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (!text(item.id)) throw new Error(`ID ${label} tidak boleh kosong.`);
    if (seen.has(item.id)) throw new Error(`ID ${label} duplikat; ID harus unik.`);
    seen.add(item.id);
  }
}

function equal(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const a = left as Record<string, unknown>;
  const b = right as Record<string, unknown>;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.prototype.hasOwnProperty.call(b, key) && equal(a[key], b[key]));
}

function requireReference(exists: boolean, label: string): void {
  if (!exists) throw new Error(`Referensi ${label} tidak ditemukan atau masih digunakan.`);
}

function validateMember(member: MemberOfficer, document: CmsDocument): void {
  if (!text(member.name)) throw new Error('Nama pengurus wajib diisi.');
  if (!text(member.role)) throw new Error('Jabatan pengurus wajib diisi.');
  const unit = document.orgUnits.find((item) => item.id === member.unitId);
  requireReference(Boolean(unit), 'unit pengurus');
  if (unit!.scope !== member.scope) throw new Error('Lingkup pengurus harus sesuai unit wilayah atau komisariat.');
  const assignment = resolveMemberAssignment(member);
  if (!['core', 'division', 'regional-team'].includes(assignment)) throw new Error('Penugasan pengurus tidak valid.');
  if (assignment === 'core' && (member.divisionId
    || (text(member.divisionName) && member.divisionName !== 'Pengurus Inti'))) {
    throw new Error('Pengurus inti tidak boleh memiliki divisi.');
  }
  if (assignment === 'division' && unit!.scope === 'wilayah') {
    throw new Error('Divisi pengurus hanya boleh ditempatkan di komisariat, bukan wilayah.');
  }
  if (assignment !== 'regional-team' && member.teamId) throw new Error('Tim wilayah hanya boleh digunakan pada penugasan tim wilayah.');
  if (assignment === 'regional-team') {
    if (unit!.scope !== 'wilayah') throw new Error('Tim wilayah hanya boleh ditempatkan di unit wilayah.');
    if (member.divisionId || text(member.divisionName)) throw new Error('Pengurus tim wilayah tidak boleh memiliki divisi.');
    const team = document.masterData.regionalTeams.find((item) =>
      member.teamId ? item.id === member.teamId : item.name === member.teamName);
    requireReference(Boolean(team) && (!member.teamName || team!.name === member.teamName), 'tim wilayah');
  }
  if (member.divisionId) {
    const division = document.divisions.find((item) => item.id === member.divisionId);
    requireReference(Boolean(division)
      && (assignment !== 'division' || !member.divisionName || division!.name === member.divisionName), 'divisi pengurus');
  } else if (assignment === 'division') {
    requireReference(document.divisions.some((division) => division.name === member.divisionName), 'divisi pengurus');
  }
}

function validateDraft(document: CmsDocument): void {
  const draft = document.leadership.draft;
  if (!draft) return;
  validatePeriod(draft.period);
  uniqueIds(draft.members, 'pengurus draf');
  for (const member of draft.members) validateMember(member, document);
}

function memberAfterMasterChanges(member: MemberOfficer, previous: CmsDocument, next: CmsDocument): MemberOfficer {
  const result = { ...member };
  const oldUnit = previous.orgUnits.find((unit) => unit.id === member.unitId);
  const newUnit = next.orgUnits.find((unit) => unit.id === member.unitId);
  if (oldUnit && newUnit && (oldUnit.name !== newUnit.name || oldUnit.campus !== newUnit.campus)) {
    result.unitName = newUnit.name;
    result.campus = newUnit.campus;
  }
  const oldDivision = previous.divisions.find((division) =>
    division.id === member.divisionId || division.name === member.divisionName);
  const newDivision = next.divisions.find((division) => division.id === oldDivision?.id);
  if (oldDivision && newDivision && oldDivision.name !== newDivision.name) result.divisionName = newDivision.name;
  const oldTeam = previous.masterData.regionalTeams.find((team) => team.id === member.teamId);
  const newTeam = next.masterData.regionalTeams.find((team) => team.id === member.teamId);
  if (oldTeam && newTeam && oldTeam.name !== newTeam.name) result.teamName = newTeam.name;
  return result;
}

function memberWithoutPhoto({ photoUrl, photoConsent, portraitKey, ...rest }: MemberOfficer) {
  return rest;
}

export function validateManagementChange(previous: CmsDocument, next: CmsDocument): void {
  if (previous.leadership.activePeriod !== next.leadership.activePeriod) {
    throw new Error('Perubahan periode aktif hanya boleh melalui aktivasi kepengurusan.');
  }
  if (!equal(previous.leadership.archives, next.leadership.archives)) {
    throw new Error('Arsip kepengurusan tidak boleh ditambah, diubah, atau dihapus melalui penyimpanan biasa.');
  }
  const archiveAlbumIds = new Set([
    ...previous.leadership.archives.map((archive) => archive.albumId),
    ...previous.galleryAlbums.filter((album) => album.archivePeriod !== undefined).map((album) => album.id),
    ...next.galleryAlbums.filter((album) => album.archivePeriod !== undefined).map((album) => album.id),
  ]);
  for (const id of archiveAlbumIds) {
    if (!equal(previous.galleryAlbums.find((album) => album.id === id), next.galleryAlbums.find((album) => album.id === id))) {
      throw new Error('Album arsip kepengurusan tidak boleh diubah atau dihapus.');
    }
  }
  for (const album of previous.galleryAlbums) {
    if (album.archivePeriod !== undefined || next.galleryAlbums.some((candidate) => candidate.id === album.id)) continue;
    const usedByPost = album.usedByPostSlug && next.posts.some((post) => post.slug === album.usedByPostSlug);
    const usedByEvent = next.events.some((event) => event.documentationAlbumId === album.id);
    if (usedByPost || usedByEvent) throw new Error('Album galeri yang masih digunakan tidak boleh dihapus.');
  }
  const collections = [
    next.posts, next.programs, next.divisions, next.orgUnits, next.events,
    next.galleryAlbums, next.members, next.partners, next.auditLogs, next.stats, next.subscribers,
    next.masterData.regionalTeams,
  ];
  for (const collection of collections) uniqueIds(collection, 'data');
  uniqueIds(next.galleryAlbums.flatMap((album) => album.items), 'item galeri');
  uniqueNames(next.divisions.map((division) => division.name), 'divisi');
  uniqueNames(next.orgUnits.map((unit) => unit.name), 'unit');
  uniqueNames(next.masterData.newsCategories, 'kategori berita');
  uniqueNames(next.masterData.eventCategories, 'kategori agenda');
  uniqueNames(next.masterData.regionalTeams.map((team) => team.name), 'tim wilayah');

  const members = [...next.members, ...(next.leadership.draft?.members || [])];
  for (const unit of previous.orgUnits) {
    const surviving = next.orgUnits.find((item) => item.id === unit.id);
    if (unit.scope === 'wilayah' && (!surviving || surviving.scope !== 'wilayah')) {
      throw new Error('Unit wilayah tidak boleh dihapus atau diubah menjadi komisariat.');
    }
    if (!surviving || surviving.name !== unit.name) {
      const used = members.some((member) => !surviving && member.unitId === unit.id)
        || next.posts.some((post) => !surviving && post.unitId === unit.id)
        || next.orgUnits.some((item) => !surviving && item.parentUnitId === unit.id)
        || next.programs.some((program) => program.executingUnit === unit.name || (!surviving && program.executingUnit === unit.id))
        || next.events.some((event) => event.organizerUnit === unit.name || (!surviving && event.organizerUnit === unit.id));
      requireReference(!used, `unit "${unit.name}" yang masih digunakan`);
    }
  }
  for (const division of previous.divisions) {
    const surviving = next.divisions.find((item) => item.id === division.id);
    if (!surviving || surviving.name !== division.name) {
      const used = members.some((member) => (!surviving && member.divisionId === division.id) || member.divisionName === division.name)
        || next.posts.some((post) => !surviving && post.divisionId === division.id)
        || next.programs.some((program) => (!surviving && program.divisionId === division.id) || program.divisionName === division.name)
        || next.events.some((event) => event.divisionName === division.name);
      requireReference(!used, `divisi "${division.name}" yang masih digunakan`);
    }
  }
  for (const [oldNames, newNames, consumers, label] of [
    [previous.masterData.newsCategories, next.masterData.newsCategories, next.posts, 'berita'],
    [previous.masterData.eventCategories, next.masterData.eventCategories, next.events, 'agenda'],
  ] as const) {
    for (const category of oldNames) {
      if (!newNames.includes(category)) {
        requireReference(!consumers.some((item) => item.category === category), `kategori ${label} "${category}" yang masih digunakan`);
      }
    }
  }
  for (const team of previous.masterData.regionalTeams) {
    const surviving = next.masterData.regionalTeams.find((item) => item.id === team.id);
    if (!surviving || surviving.name !== team.name) {
      requireReference(!members.some((member) =>
        (!surviving && member.teamId === team.id) || member.teamName === team.name), `tim "${team.name}" yang masih digunakan`);
    }
  }
  for (const member of next.members) {
    const oldMember = previous.members.find((item) => item.id === member.id);
    if (equal(oldMember, member)) continue;
    if (oldMember && equal(memberWithoutPhoto(oldMember), memberWithoutPhoto(member))) continue;
    if (oldMember && equal(memberAfterMasterChanges(oldMember, previous, next), member)) continue;
    validateMember(member, next);
  }
  for (const unit of next.orgUnits) {
    if (equal(previous.orgUnits.find((item) => item.id === unit.id), unit)) continue;
    if (unit.parentUnitId) requireReference(next.orgUnits.some((parent) =>
      parent.id === unit.parentUnitId && parent.id !== unit.id && parent.scope === 'wilayah'), 'unit induk');
  }
  for (const post of next.posts) {
    if (equal(previous.posts.find((item) => item.id === post.id), post)) continue;
    requireReference(next.orgUnits.some((unit) => unit.id === post.unitId), 'unit berita');
    if (post.divisionId) requireReference(next.divisions.some((division) => division.id === post.divisionId), 'divisi berita');
    requireReference(next.masterData.newsCategories.includes(post.category), 'kategori berita');
  }
  for (const program of next.programs) {
    if (equal(previous.programs.find((item) => item.id === program.id), program)) continue;
    requireReference(next.divisions.some((division) => division.id === program.divisionId), 'divisi program');
    if (program.executingUnit.startsWith('unit-')) {
      requireReference(next.orgUnits.some((unit) => unit.id === program.executingUnit), 'unit program');
    }
  }
  for (const event of next.events) {
    const oldEvent = previous.events.find((item) => item.id === event.id);
    if (equal(oldEvent, event)) continue;
    if (text(event.divisionName)) {
      requireReference(next.divisions.some((division) => division.name === event.divisionName), 'divisi agenda');
    }
    requireReference(next.masterData.eventCategories.includes(event.category), 'kategori agenda');
    if (!oldEvent || oldEvent.organizerUnit !== event.organizerUnit) {
      requireReference(next.orgUnits.some((unit) => unit.id === event.organizerUnit || unit.name === event.organizerUnit), 'unit agenda');
    }
  }
  validateDraft(next);
}

export function activateLeadership(document: CmsDocument, date: string): CmsDocument {
  const draft = document.leadership.draft;
  if (!draft) throw new Error('Draf kepengurusan belum tersedia.');
  if (!draft.members.length) throw new Error('Draf kepengurusan tidak boleh kosong.');
  validateManagementChange(document, document);
  if (periodKey(draft.period) === periodKey(document.leadership.activePeriod)
    || document.leadership.archives.some((archive) => periodKey(archive.period) === periodKey(draft.period))
    || document.members.some((member) => periodKey(member.period) === periodKey(draft.period))) {
    throw new Error('Periode baru sudah aktif atau pernah digunakan dalam arsip.');
  }
  if (!draft.members.some((member) => member.scope === 'wilayah'
    && member.role.trim().toLocaleLowerCase('id') === 'ketua umum'
    && resolveMemberAssignment(member) === 'core')) {
    throw new Error('Draf wajib memiliki Ketua Umum tingkat wilayah.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))
    || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error('Tanggal aktivasi tidak valid.');
  }
  const result = structuredClone(document);
  const periods = new Map<string, { period: string; members: MemberOfficer[] }>();
  for (const member of document.members) {
    const period = member.period.trim() || document.leadership.activePeriod;
    const key = periodKey(period);
    const group = periods.get(key) || { period, members: [] };
    group.members.push(member);
    periods.set(key, group);
  }
  for (const [key, group] of periods) {
    const albumId = `leadership-archive-${encodeURIComponent(key)}`;
    if (document.leadership.archives.some((archive) => periodKey(archive.period) === key)
      || document.galleryAlbums.some((album) => album.id === albumId
        || (album.archivePeriod !== undefined && periodKey(album.archivePeriod) === key))) {
      throw new Error('Arsip atau album untuk periode ini sudah tersedia.');
    }
    result.leadership.archives.push({
      period: group.period, members: structuredClone(group.members), albumId,
    });
    result.galleryAlbums.push({
      id: albumId,
      title: `Arsip Kepengurusan ${group.period}`,
      category: 'Arsip Kepengurusan',
      archivePeriod: group.period,
      date,
      location: 'Maluku',
      photographer: 'Arsip GenBI Maluku',
      description: `Susunan pengurus GenBI Maluku periode ${group.period}.`,
      visualTheme: 'leadership',
      items: group.members.map((member) => ({
        id: `${albumId}-${encodeURIComponent(member.id)}`,
        title: member.name,
        caption: `${member.name}, ${member.role} · ${member.unitName}`,
        mediaType: 'Photo',
        durationOrResolution: 'Arsip pengurus',
        visualTheme: 'leadership',
        ...(member.photoConsent === true && text(member.photoUrl) ? { imageUrl: member.photoUrl.trim() } : {}),
        archivedMember: {
          name: member.name, role: member.role, unitName: member.unitName, photoConsent: member.photoConsent === true,
          ...(member.photoConsent === true && member.portraitKey ? { portraitKey: member.portraitKey } : {}),
        },
      })),
    });
  }
  result.members = structuredClone(draft.members).map((member) => ({ ...member, period: draft.period }));
  result.orgUnits = result.orgUnits.map((unit) => ({ ...unit, period: draft.period }));
  result.leadership.activePeriod = draft.period;
  delete result.leadership.draft;
  return result;
}
