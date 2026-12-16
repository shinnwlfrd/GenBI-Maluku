import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCmsDocument } from './adminManagement';
import { editMasterData, deleteMasterData } from './masterDataEdits';

test('renaming a division keeps member and program references synchronized', () => {
  const doc = normalizeCmsDocument({});
  const division = doc.divisions[0];
  const changed = editMasterData(doc, 'division', division.id, { name: 'Literasi', code: division.code, summary: '', active: true });
  assert.equal(changed.divisions[0].name, 'Literasi');
  assert.ok(changed.members.filter(m => m.divisionId === division.id).every(m => m.divisionName === 'Literasi'));
  assert.ok(changed.programs.filter(p => p.divisionId === division.id).every(p => p.divisionName === 'Literasi'));
  assert.equal(doc.divisions[0].name, division.name);
});

test('deleting a referenced komisariat fails without changing its members', () => {
  const doc = normalizeCmsDocument({});
  const unit = doc.orgUnits.find(u => u.scope === 'komisariat')!;
  assert.throws(() => deleteMasterData(doc, 'unit', unit.id));
  assert.ok(doc.orgUnits.some(u => u.id === unit.id));
});

test('unused categories support create, rename and delete', () => {
  const doc = normalizeCmsDocument({});
  const created = editMasterData(doc, 'news-category', null, { name: 'Kegiatan Baru' });
  const edited = editMasterData(created, 'news-category', 'Kegiatan Baru', { name: 'Kegiatan Kampus' });
  assert.ok(edited.masterData.newsCategories.includes('Kegiatan Kampus'));
  const deleted = deleteMasterData(edited, 'news-category', 'Kegiatan Kampus');
  assert.ok(!deleted.masterData.newsCategories.includes('Kegiatan Kampus'));
});
