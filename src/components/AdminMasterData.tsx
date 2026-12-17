import React, { useState } from 'react';
import { Button, Card, Field } from './DesignSystemUI';
import { StatusNotice } from './FeedbackState';
import type { CmsDocument } from '../utils/adminManagement';
import { deleteMasterData, editMasterData } from '../utils/masterDataEdits';

interface AdminMasterDataProps {
  document: CmsDocument;
  onChange: (next: CmsDocument) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

type MasterKind = 'unit' | 'division' | 'news-category' | 'event-category' | 'team';
type MasterValues = Parameters<typeof editMasterData>[3];
const sections: { kind: MasterKind; label: string }[] = [
  { kind: 'unit', label: 'Komisariat' },
  { kind: 'division', label: 'Divisi' },
  { kind: 'news-category', label: 'Kategori berita' },
  { kind: 'event-category', label: 'Kategori agenda' },
  { kind: 'team', label: 'Tim wilayah' },
];
const control = 'w-full min-h-11 rounded-lg border border-ink-muted bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-navy-900';

export const AdminMasterData: React.FC<AdminMasterDataProps> = ({
  document, onChange, canCreate = true, canEdit = true, canDelete = true,
}) => {
  const [kind, setKind] = useState<MasterKind>('unit');
  const [editing, setEditing] = useState<{ id: string | null; values: MasterValues } | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const label = sections.find(section => section.kind === kind)!.label;
  const rows: { id: string; values: MasterValues; detail?: string }[] =
    kind === 'unit' ? document.orgUnits.filter(unit => unit.scope === 'komisariat').map(unit => ({
      id: unit.id,
      values: { name: unit.name, campus: unit.campus ?? '', period: unit.period, summary: unit.description, active: unit.active },
      detail: unit.campus ?? '',
    })) : kind === 'division' ? document.divisions.map(division => ({
      id: division.id, values: { ...division }, detail: division.code,
    })) : kind === 'team' ? document.masterData.regionalTeams.map(team => ({
      id: team.id, values: { name: team.name, active: team.active },
    })) : (kind === 'news-category' ? document.masterData.newsCategories : document.masterData.eventCategories).map(name => ({
      id: name, values: { name },
    }));

  const beginEdit = (id: string | null, values: MasterValues) => {
    setEditing({ id, values });
    setError('');
    setFeedback('');
  };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || (editing.id === null ? !canCreate : !canEdit)) return;
    const form = new FormData(event.currentTarget);
    const values: MasterValues = { name: String(form.get('name') ?? '').trim() };
    if (!values.name) {
      setError('Nama wajib diisi.');
      return;
    }
    if (kind === 'division') {
      values.code = String(form.get('code') ?? '').trim();
      values.summary = String(form.get('summary') ?? '').trim();
    }
    if (kind === 'unit') {
      values.campus = String(form.get('campus') ?? '').trim();
      values.period = String(form.get('period') ?? '').trim();
      values.summary = String(form.get('summary') ?? '').trim();
    }
    if (kind === 'unit' || kind === 'division' || kind === 'team') values.active = form.has('active');
    try {
      onChange(editMasterData(document, kind, editing.id, values));
      setEditing(null);
      setError('');
      setFeedback('Perubahan diterapkan secara lokal. Gunakan Simpan untuk menyimpan ke server.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Data tidak dapat disimpan.');
    }
  };
  const remove = (id: string, name: string) => {
    if (!canDelete || !window.confirm(`Hapus ${name}? Data yang masih digunakan tidak dapat dihapus.`)) return;
    try {
      onChange(deleteMasterData(document, kind, id));
      if (editing?.id === id) setEditing(null);
      setError('');
      setFeedback('Data dihapus secara lokal. Gunakan Simpan untuk menyimpan ke server.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Data tidak dapat dihapus.');
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      <div>
        <h2 className="text-xl font-bold text-ink">Data master</h2>
        <p className="mt-1 text-sm text-ink-muted">Kelola pilihan yang digunakan pada konten dan susunan pengurus. Unit wilayah tetap dipertahankan.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis data master">
        {sections.map(section => (
          <Button key={section.kind} variant={kind === section.kind ? 'primary' : 'outline'} aria-pressed={kind === section.kind}
            onClick={() => { setKind(section.kind); setEditing(null); setError(''); setFeedback(''); }}>
            {section.label}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="space-y-2 text-sm">
        {error && <StatusNotice tone="error">{error}</StatusNotice>}
        {feedback && <StatusNotice tone="info">{feedback}</StatusNotice>}
      </div>
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink">{label}</h3>
          {canCreate && <Button onClick={() => beginEdit(null, { name: '', active: true })}>Tambah {label.toLowerCase()}</Button>}
        </div>
        {rows.length === 0 ? <p className="mt-5 text-sm text-ink-muted">Belum ada {label.toLowerCase()}.</p> : (
          <ul className="mt-4 divide-y divide-line">
            {rows.map(row => (
              <li key={row.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 break-words">
                  <p className="font-semibold text-ink">{row.values.name}</p>
                  {row.detail && <p className="text-sm text-ink-muted">{row.detail}</p>}
                  {typeof row.values.active === 'boolean' && <p className="text-sm text-ink-muted">{row.values.active ? 'Aktif' : 'Nonaktif'}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {canEdit && <Button variant="outline" aria-label={`Edit ${row.values.name}`} onClick={() => beginEdit(row.id, row.values)}>Edit</Button>}
                  {canDelete && <Button variant="accent" aria-label={`Hapus ${row.values.name}`} onClick={() => remove(row.id, row.values.name)}>Hapus</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && (editing.id === null ? canCreate : canEdit) && (
        <Card className="p-4 sm:p-6">
          <h3 className="mb-4 text-lg font-semibold text-ink">{editing.id === null ? 'Tambah' : 'Edit'} {label.toLowerCase()}</h3>
          <form key={`${kind}-${editing.id ?? 'new'}`} onSubmit={save} className="space-y-4">
            <Field id="master-name" label="Nama">
              <input id="master-name" name="name" required maxLength={160} defaultValue={editing.values.name} className={control} />
            </Field>
            {kind === 'division' && <Field id="master-code" label="Kode divisi">
              <input id="master-code" name="code" required maxLength={40} defaultValue={editing.values.code} className={control} />
            </Field>}
            {kind === 'unit' && <>
              <Field id="master-campus" label="Kampus">
                <input id="master-campus" name="campus" required maxLength={160} defaultValue={editing.values.campus} className={control} />
              </Field>
              <Field id="master-period" label="Periode">
                <input id="master-period" name="period" required maxLength={80} defaultValue={editing.values.period} className={control} />
              </Field>
            </>}
            {(kind === 'unit' || kind === 'division') && <Field id="master-summary" label="Ringkasan">
              <textarea id="master-summary" name="summary" rows={3} maxLength={2000} defaultValue={editing.values.summary} className={control} />
            </Field>}
            {(kind === 'unit' || kind === 'division' || kind === 'team') && (
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                <input type="checkbox" name="active" defaultChecked={editing.values.active ?? true} className="h-5 w-5 cursor-pointer" /> Aktif
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Terapkan perubahan</Button>
              <Button variant="outline" onClick={() => { setEditing(null); setError(''); }}>Batal</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};
