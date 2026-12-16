import { CmsDocument, validateManagementChange } from './adminManagement';

export type MasterKind = 'unit' | 'division' | 'news-category' | 'event-category' | 'team';
export interface MasterValues {
  name: string;
  code?: string;
  summary?: string;
  campus?: string;
  period?: string;
  active?: boolean;
}

export function editMasterData(document: CmsDocument, kind: MasterKind, id: string | null, values: MasterValues): CmsDocument {
  const next = structuredClone(document);
  const name = values.name.trim();
  if (!name) throw new Error('Nama wajib diisi.');
  const active = values.active ?? true;
  const newId = id ?? crypto.randomUUID();
  if (kind === 'unit') {
    const old = next.orgUnits.find(u => u.id === id);
    if (id && !old) throw new Error('Komisariat tidak ditemukan.');
    const unit = {
      ...(old ?? { id: newId, scope: 'komisariat' as const, parentUnitId: next.orgUnits.find(u => u.scope === 'wilayah')?.id ?? null,
        publicContactHandle: '', verifiedHandleUrl: null, socialChannels: [], structureReady: false }),
      name, active, campus: values.campus?.trim() || name,
      period: values.period?.trim() || next.leadership.activePeriod, description: values.summary?.trim() ?? '',
    };
    next.orgUnits = old ? next.orgUnits.map(u => u.id === id ? unit : u) : [...next.orgUnits, unit];
    for (const members of [next.members, next.leadership.draft?.members ?? []]) {
      for (const member of members) if (member.unitId === id) {
        member.unitName = unit.name;
        member.campus = unit.campus;
      }
    }
    if (old) {
      next.posts.forEach(p => { if (p.unitId === id) p.unitLabel = name; });
      next.events.forEach(e => { if (e.organizerUnit === old.name) e.organizerUnit = name; });
      next.programs.forEach(p => { if (p.executingUnit === old.name) p.executingUnit = name; });
    }
  } else if (kind === 'division') {
    const old = next.divisions.find(d => d.id === id);
    if (id && !old) throw new Error('Divisi tidak ditemukan.');
    const division = { id: newId, name, code: values.code?.trim() || name.toUpperCase().slice(0, 8),
      summary: values.summary?.trim() ?? '', order: old?.order ?? next.divisions.length + 1, active };
    next.divisions = old ? next.divisions.map(d => d.id === id ? division : d) : [...next.divisions, division];
    for (const members of [next.members, next.leadership.draft?.members ?? []]) {
      members.forEach(m => { if (m.divisionId === id || (old && m.divisionName === old.name)) m.divisionName = name; });
    }
    if (old) {
      next.programs.forEach(p => { if (p.divisionId === id || p.divisionName === old.name) p.divisionName = name; });
      next.events.forEach(e => { if (e.divisionName === old.name) e.divisionName = name; });
    }
  } else if (kind === 'team') {
    const old = next.masterData.regionalTeams.find(t => t.id === id);
    if (id && !old) throw new Error('Tim wilayah tidak ditemukan.');
    const team = { id: newId, name, active };
    next.masterData.regionalTeams = old ? next.masterData.regionalTeams.map(t => t.id === id ? team : t) : [...next.masterData.regionalTeams, team];
    for (const members of [next.members, next.leadership.draft?.members ?? []]) {
      members.forEach(m => { if (m.teamId === id) m.teamName = name; });
    }
  } else {
    const key = kind === 'news-category' ? 'newsCategories' : 'eventCategories';
    const categories = next.masterData[key];
    if (id && !categories.includes(id)) throw new Error('Kategori tidak ditemukan.');
    if (categories.some(c => c.toLocaleLowerCase('id') === name.toLocaleLowerCase('id') && c !== id)) throw new Error('Nama kategori sudah dipakai.');
    next.masterData[key] = id ? categories.map(c => c === id ? name : c) : [...categories, name];
    if (id) {
      const items = kind === 'news-category' ? next.posts : next.events;
      items.forEach(item => { if (item.category === id) item.category = name; });
    }
  }
  validateManagementChange(document, next);
  return next;
}

export function deleteMasterData(document: CmsDocument, kind: MasterKind, id: string): CmsDocument {
  const next = structuredClone(document);
  if (kind === 'unit') next.orgUnits = next.orgUnits.filter(u => u.id !== id);
  else if (kind === 'division') next.divisions = next.divisions.filter(d => d.id !== id);
  else if (kind === 'team') next.masterData.regionalTeams = next.masterData.regionalTeams.filter(t => t.id !== id);
  else {
    const key = kind === 'news-category' ? 'newsCategories' : 'eventCategories';
    next.masterData[key] = next.masterData[key].filter(c => c !== id);
  }
  validateManagementChange(document, next);
  return next;
}
