import React, { useState } from 'react';
import type { EditorialStatus, EventItem } from '../types';
import type { CmsDocument } from '../utils/adminManagement';
import { generateSlug } from '../utils/cmsLogic';
import { Button, Card, Field } from './DesignSystemUI';
import { StatusNotice } from './FeedbackState';

interface AdminAgendaProps {
  document: CmsDocument;
  onChange: (next: CmsDocument) => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

const control = 'w-full min-h-11 rounded-lg border border-ink-muted bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-navy-900';
const statuses: EditorialStatus[] = ['Draft', 'In Review', 'Scheduled', 'Published', 'Archived', 'Rejected'];

export const AdminAgenda: React.FC<AdminAgendaProps> = ({ document, onChange, canCreate, canEdit, canDelete }) => {
  const [editing, setEditing] = useState<EventItem | 'new' | null>(null);
  const [unitName, setUnitName] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const current = editing && editing !== 'new' ? editing : undefined;
  const unit = document.orgUnits.find(item => item.name === unitName);
  const beginEdit = (item: EventItem | 'new') => {
    setEditing(item);
    setUnitName(item === 'new' ? document.orgUnits.find(candidate => candidate.active)?.name ?? '' : item.organizerUnit);
    setError('');
    setFeedback('');
  };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || (editing === 'new' ? !canCreate : !canEdit)) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    const date = text('date');
    const endDate = text('endDate');
    if (endDate < date) {
      setError('Tanggal selesai tidak boleh mendahului tanggal mulai.');
      return;
    }
    const organizer = document.orgUnits.find(item => item.name === text('organizerUnit'));
    const divisionName = text('divisionName');
    if (!organizer || (divisionName && !document.divisions.some(item => item.name === divisionName))) {
      setError('Pilih penyelenggara dan divisi dari data master yang tersedia.');
      return;
    }
    if (!document.masterData.eventCategories.includes(text('category'))) {
      setError('Pilih kategori agenda dari data master.');
      return;
    }
    const status = text('status') as EditorialStatus;
    if (!statuses.includes(status)) {
      setError('Status agenda tidak valid.');
      return;
    }
    try {
      const id = current?.id ?? crypto.randomUUID();
      const title = text('title');
      const baseSlug = generateSlug(title);
      const item: EventItem = {
        ...current,
        id,
        slug: current?.slug ?? (document.events.some(candidate => candidate.slug === baseSlug) ? `${baseSlug}-${id}` : baseSlug),
        title,
        date,
        endDate,
        timeRange: text('timeRange'),
        location: text('location'),
        organizerUnit: organizer.name,
        divisionName,
        category: text('category'),
        summary: text('summary'),
        status,
        registrationOpen: current?.registrationOpen ?? false,
        registrationUrl: current?.registrationUrl ?? '',
      };
      if (!title || !date || !endDate || !item.location || !item.summary) {
        setError('Judul, tanggal, lokasi, dan ringkasan wajib diisi.');
        return;
      }
      onChange({ ...document, events: current ? document.events.map(candidate => candidate.id === id ? item : candidate) : [...document.events, item] });
      setEditing(null);
      setError('');
      setFeedback('Agenda diterapkan secara lokal. Gunakan Simpan untuk menyimpan ke server.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Agenda tidak dapat disimpan.');
    }
  };
  const remove = (item: EventItem) => {
    if (!canDelete || !window.confirm(`Hapus agenda "${item.title}"? Tindakan ini tidak menghapus album dokumentasi.`)) return;
    try {
      onChange({ ...document, events: document.events.filter(candidate => candidate.id !== item.id) });
      if (current?.id === item.id) setEditing(null);
      setError('');
      setFeedback('Agenda dihapus secara lokal. Gunakan Simpan untuk menyimpan ke server.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Agenda tidak dapat dihapus.');
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-xl font-bold text-ink">Agenda</h2><p className="mt-1 text-sm text-ink-muted">Kelola jadwal kegiatan. Pengaturan pendaftaran yang sudah ada tetap dipertahankan.</p></div>
        {canCreate && <Button onClick={() => beginEdit('new')}>Tambah agenda</Button>}
      </div>
      <div aria-live="polite" className="space-y-2 text-sm">
        {error && <StatusNotice tone="error">{error}</StatusNotice>}
        {feedback && <StatusNotice tone="info">{feedback}</StatusNotice>}
      </div>
      {editing && (editing === 'new' ? canCreate : canEdit) && <Card className="p-4 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold text-ink">{current ? 'Edit agenda' : 'Tambah agenda'}</h3>
        <form key={current?.id ?? 'new'} onSubmit={save} className="space-y-4">
          <Field id="agenda-title" label="Judul">
            <input id="agenda-title" name="title" required maxLength={200} defaultValue={current?.title} className={control} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="agenda-date" label="Tanggal mulai">
              <input id="agenda-date" name="date" type="date" required defaultValue={current?.date} className={control} />
            </Field>
            <Field id="agenda-end-date" label="Tanggal selesai">
              <input id="agenda-end-date" name="endDate" type="date" required defaultValue={current?.endDate} className={control} />
            </Field>
          </div>
          <Field id="agenda-time" label="Waktu">
            <input id="agenda-time" name="timeRange" maxLength={120} defaultValue={current?.timeRange} className={control} />
          </Field>
          <Field id="agenda-location" label="Lokasi">
            <input id="agenda-location" name="location" required maxLength={240} defaultValue={current?.location} className={control} />
          </Field>
          <Field id="agenda-unit" label="Penyelenggara">
            <select id="agenda-unit" name="organizerUnit" required value={unitName} onChange={event => setUnitName(event.target.value)} className={`${control} cursor-pointer`}>
              <option value="">Pilih unit</option>
              {document.orgUnits.filter(item => item.active || item.name === current?.organizerUnit).map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
            </select>
          </Field>
          <Field id="agenda-division" label="Divisi (opsional)">
            <select id="agenda-division" name="divisionName" defaultValue={current?.divisionName ?? ''} className={`${control} cursor-pointer`}>
              <option value="">Tanpa divisi</option>
              {document.divisions.filter(item => item.active || item.name === current?.divisionName).map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
            </select>
          </Field>
          <Field id="agenda-category" label="Kategori">
            <select id="agenda-category" name="category" required defaultValue={current?.category ?? ''} className={`${control} cursor-pointer`}>
              <option value="">Pilih kategori</option>
              {document.masterData.eventCategories.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
          </Field>
          {document.masterData.eventCategories.length === 0 && <p className="text-sm text-danger">Tambahkan kategori agenda pada Data master sebelum menyimpan.</p>}
          <Field id="agenda-summary" label="Ringkasan">
            <textarea id="agenda-summary" name="summary" required rows={4} maxLength={4000} defaultValue={current?.summary} className={control} />
          </Field>
          <Field id="agenda-status" label="Status">
            <select id="agenda-status" name="status" defaultValue={current?.status ?? 'Draft'} className={`${control} cursor-pointer`}>
              {statuses.map(status => <option key={status} value={status}>{status}</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!document.masterData.eventCategories.length || !unit}>Terapkan agenda</Button>
            <Button variant="outline" onClick={() => { setEditing(null); setError(''); }}>Batal</Button>
          </div>
        </form>
      </Card>}
      <Card className="p-4 sm:p-6">
        {document.events.length === 0 ? <p className="text-sm text-ink-muted">Belum ada agenda.</p> : (
          <ul className="divide-y divide-line">
            {document.events.map(item => <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:justify-between">
              <div className="min-w-0 break-words">
                <h3 className="font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{item.date} sampai {item.endDate} · {item.status}</p>
                <p className="text-sm text-ink-muted">{item.organizerUnit} · {item.category}</p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {canEdit && <Button variant="outline" aria-label={`Edit agenda ${item.title}`} onClick={() => beginEdit(item)}>Edit</Button>}
                {canDelete && <Button variant="accent" aria-label={`Hapus agenda ${item.title}`} onClick={() => remove(item)}>Hapus</Button>}
              </div>
            </li>)}
          </ul>
        )}
      </Card>
    </div>
  );
};
