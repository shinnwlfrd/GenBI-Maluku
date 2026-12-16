import React, { useEffect, useRef, useState } from 'react';
import type { MemberOfficer } from '../types';
import { memberGroupLabel, resolveMemberAssignment, type CmsDocument } from '../utils/adminManagement';
import { Button, Card, Field } from './DesignSystemUI';

interface AdminLeadershipProps {
  document: CmsDocument;
  onChange: (next: CmsDocument) => void;
  onActivate: () => Promise<void>;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  busy: boolean;
}

const control = 'w-full min-h-11 rounded-lg border border-ink-muted bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-navy-900';
type Assignment = NonNullable<MemberOfficer['assignment']>;

export const AdminLeadership: React.FC<AdminLeadershipProps> = ({ document, onChange, onActivate, canCreate, canEdit, canDelete, busy }) => {
  const draft = document.leadership.draft;
  const [editing, setEditing] = useState<MemberOfficer | 'new' | null>(null);
  const [unitId, setUnitId] = useState('');
  const [assignment, setAssignment] = useState<Assignment>('core');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [photoConsent, setPhotoConsent] = useState(false);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const readerRef = useRef<FileReader | null>(null);
  const locked = busy || activating;
  const member = editing && editing !== 'new' ? editing : undefined;
  const canSaveMember = editing === 'new' ? canCreate : canEdit;
  const unit = document.orgUnits.find(item => item.id === unitId);

  useEffect(() => () => { readerRef.current?.abort(); }, []);

  const closeEditor = () => {
    readerRef.current?.abort();
    readerRef.current = null;
    setReadingPhoto(false);
    setEditing(null);
    setError('');
  };
  const updateDraft = (next: NonNullable<CmsDocument['leadership']['draft']> | undefined, message: string) => {
    try {
      onChange({ ...document, leadership: { ...document.leadership, draft: next } });
      setError('');
      setFeedback(message);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Draf tidak dapat diperbarui.');
      return false;
    }
  };
  const savePeriod = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!(draft ? canEdit : canCreate) || locked) return;
    const period = String(new FormData(event.currentTarget).get('period') ?? '').trim();
    const years = period.match(/^(\d{4})[-/](\d{4})$/);
    if (!years || Number(years[2]) <= Number(years[1])) {
      setError('Gunakan periode tahun awal-tahun akhir dengan tahun akhir lebih besar, misalnya format YYYY-YYYY.');
      return;
    }
    if (period === document.leadership.activePeriod || document.leadership.archives.some(archive => archive.period === period)) {
      setError('Gunakan periode baru yang berbeda dari periode aktif dan arsip.');
      return;
    }
    updateDraft({
      period,
      members: draft?.members.map(item => ({ ...item, period })) ?? [],
    }, 'Periode draf diterapkan secara lokal. Gunakan Simpan sebelum aktivasi.');
  };
  const beginEdit = (next: MemberOfficer | 'new') => {
    if (!(next === 'new' ? canCreate : canEdit) || locked) return;
    readerRef.current?.abort();
    readerRef.current = null;
    setReadingPhoto(false);
    setEditing(next);
    setUnitId(next === 'new' ? document.orgUnits.find(item => item.active)?.id ?? '' : next.unitId);
    setAssignment(next === 'new' ? 'core' : resolveMemberAssignment(next));
    setPhotoUrl(next === 'new' ? undefined : next.photoUrl);
    setPhotoConsent(next === 'new' ? false : next.photoConsent);
    setError('');
    setFeedback('');
  };
  const uploadPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !editing || !canSaveMember || locked) return;
    readerRef.current?.abort();
    readerRef.current = null;
    setReadingPhoto(false);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 500 * 1024) {
      setError('Pilih foto PNG, JPEG, atau WebP berukuran maksimal 500 KB.');
      return;
    }
    const reader = new FileReader();
    readerRef.current = reader;
    setReadingPhoto(true);
    setError('');
    reader.onload = () => {
      if (readerRef.current !== reader) return;
      if (typeof reader.result !== 'string') {
        setError('Berkas foto tidak dapat dibaca.');
      } else {
        setPhotoUrl(reader.result);
        setFeedback('Foto selesai dibaca. Persetujuan publikasi tetap harus diperiksa.');
      }
      setReadingPhoto(false);
      readerRef.current = null;
    };
    reader.onerror = () => {
      if (readerRef.current !== reader) return;
      setError('Foto gagal dibaca. Pilih ulang berkas foto.');
      setReadingPhoto(false);
      readerRef.current = null;
    };
    reader.readAsDataURL(file);
  };
  const saveMember = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !editing || !canSaveMember || locked || readingPhoto) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    const division = assignment === 'division' ? document.divisions.find(item => item.id === text('divisionId')) : undefined;
    const team = assignment === 'regional-team' ? document.masterData.regionalTeams.find(item => item.id === text('teamId')) : undefined;
    if (!unit || !text('name') || !text('role')) {
      setError('Nama, jabatan, dan unit pengurus wajib diisi.');
      return;
    }
    if ((assignment === 'division' && (unit.scope !== 'komisariat' || !division)) ||
        (assignment === 'regional-team' && (unit.scope !== 'wilayah' || !team))) {
      setError('Pilih divisi untuk komisariat atau tim untuk wilayah sesuai penugasan.');
      return;
    }
    try {
      const next: MemberOfficer = {
        ...member,
        id: member?.id ?? crypto.randomUUID(),
        unitId: unit.id,
        unitName: unit.name,
        scope: unit.scope,
        campus: unit.campus,
        assignment,
        divisionId: division?.id,
        divisionName: division?.name,
        teamId: team?.id,
        teamName: team?.name,
        name: text('name'),
        role: text('role'),
        major: text('major'),
        bio: text('bio'),
        period: draft.period,
        photoConsent,
        photoUrl,
        portraitKey: photoUrl ? undefined : member?.portraitKey,
      };
      const members = member ? draft.members.map(item => item.id === member.id ? next : item) : [...draft.members, next];
      if (updateDraft({ ...draft, members }, 'Susunan draf diterapkan secara lokal. Gunakan Simpan sebelum aktivasi.')) closeEditor();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengurus tidak dapat disimpan.');
    }
  };
  const removeMember = (item: MemberOfficer) => {
    if (!canDelete || locked || !draft || !window.confirm(`Hapus ${item.name} dari draf? Susunan aktif tidak berubah.`)) return;
    if (updateDraft({ ...draft, members: draft.members.filter(candidate => candidate.id !== item.id) }, 'Pengurus dihapus dari draf lokal. Gunakan Simpan untuk menyimpan ke server.')) {
      if (member?.id === item.id) closeEditor();
    }
  };
  const removeDraft = () => {
    if (!canDelete || locked || !draft || !window.confirm('Hapus seluruh draf kepengurusan? Susunan aktif dan arsip tetap dipertahankan.')) return;
    if (updateDraft(undefined, 'Draf dihapus secara lokal. Gunakan Simpan untuk menyimpan ke server.')) closeEditor();
  };
  const activate = async () => {
    if (!canEdit || locked || !draft || editing || readingPhoto) return;
    if (!window.confirm([
      `Aktifkan periode ${draft.period}?`,
      `Periode aktif ${document.leadership.activePeriod || '(belum ditetapkan)'} akan diarsipkan.`,
      'Susunan pengurus lama disimpan sebagai arsip baca-saja.',
      'Hanya foto dengan persetujuan publikasi yang ditampilkan di galeri publik.',
      'Data master, konten, dan pengguna tetap dipertahankan.',
      'Draf harus tersimpan ke server sebelum aktivasi.',
    ].join('\n'))) return;
    setActivating(true);
    setError('');
    setFeedback('');
    try {
      await onActivate();
      setFeedback('Periode berhasil diaktifkan dan periode lama diarsipkan.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Aktivasi gagal. Draf tetap tersedia untuk diperbaiki.');
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5" aria-busy={locked || readingPhoto}>
      <div>
        <h2 className="text-xl font-bold text-ink">Pergantian kepengurusan</h2>
        <p className="mt-1 text-sm text-ink-muted">Periode aktif: <strong className="text-ink">{document.leadership.activePeriod || 'Belum ditetapkan'}</strong></p>
      </div>
      <Card className="p-4 sm:p-6">
        <h3 className="font-semibold text-ink">Yang perlu disiapkan</h3>
        <p className="mt-2 text-sm text-ink-muted">Isi periode baru dan susunan pengurus, lalu periksa persetujuan foto. Draf baru dimulai tanpa menyalin pengurus lama. Komisariat, divisi, kategori, tim wilayah, konten, dan pengguna tetap dipertahankan.</p>
        <p className="mt-2 text-sm text-ink-muted">Simpan perubahan ke server sebelum aktivasi. Server memeriksa susunan akhir, termasuk Ketua Umum wilayah dengan penugasan Pengurus inti.</p>
      </Card>
      <div aria-live="polite" className="text-sm">
        {locked && <p role="status" className="text-ink">Memproses perubahan kepengurusan...</p>}
        {readingPhoto && <p role="status" className="text-ink">Membaca berkas foto...</p>}
        {error && <p role="alert" className="text-danger">{error}</p>}
        {feedback && <p className="text-ink">{feedback}</p>}
      </div>
      <Card className="p-4 sm:p-6">
        <h3 className="text-lg font-semibold text-ink">{draft ? `Draf periode ${draft.period}` : 'Belum ada draf periode baru'}</h3>
        {(draft ? canEdit : canCreate) && <form key={draft?.period ?? 'new-period'} onSubmit={savePeriod} className="mt-4 space-y-3">
          <fieldset disabled={locked} className="space-y-3">
            <Field id="leadership-period" label={draft ? 'Periode draf' : 'Periode baru'} hint="Format YYYY-YYYY atau YYYY/YYYY. Pengurus lama tidak disalin ke draf baru.">
              <input id="leadership-period" name="period" required maxLength={9} defaultValue={draft?.period} className={control} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">{draft ? 'Terapkan periode' : 'Buat draf periode'}</Button>
            </div>
          </fieldset>
        </form>}
        {draft && canDelete && <Button variant="accent" disabled={locked} onClick={removeDraft} className="mt-3">Hapus draf</Button>}
        {!draft && <p className="mt-4 text-sm text-ink-muted">Susunan aktif tetap digunakan sampai draf baru diaktifkan.</p>}
        {draft && <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h4 className="font-semibold text-ink">Pengurus dalam draf ({draft.members.length})</h4>
            {canCreate && <Button disabled={locked || readingPhoto} onClick={() => beginEdit('new')}>Tambah pengurus</Button>}
          </div>
          {draft.members.length === 0 ? <p className="mt-4 text-sm text-ink-muted">Belum ada pengurus dalam draf. Tambahkan susunan baru sebelum aktivasi.</p> : (
            <ul className="mt-3 divide-y divide-line">
              {draft.members.map(item => <li key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:justify-between">
                <div className="min-w-0 break-words">
                  <p className="font-semibold text-ink">{item.name}</p>
                  <p className="text-sm text-ink-muted">{item.role} · {memberGroupLabel(item)}</p>
                  <p className="text-sm text-ink-muted">{item.unitName}</p>
                  <p className="text-sm text-ink-muted">Persetujuan foto: {item.photoConsent ? 'Ya' : 'Tidak'}</p>
                </div>
                {(canEdit || canDelete) && <div className="flex flex-wrap items-start gap-2">
                  {canEdit && <Button variant="outline" disabled={locked || readingPhoto} aria-label={`Edit pengurus ${item.name}`} onClick={() => beginEdit(item)}>Edit</Button>}
                  {canDelete && <Button variant="accent" disabled={locked || readingPhoto} aria-label={`Hapus pengurus ${item.name}`} onClick={() => removeMember(item)}>Hapus</Button>}
                </div>}
              </li>)}
            </ul>
          )}
        </>}
      </Card>
      {draft && editing && canSaveMember && <Card className="p-4 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold text-ink">{member ? 'Edit pengurus draf' : 'Tambah pengurus draf'}</h3>
        <form key={member?.id ?? 'new-member'} onSubmit={saveMember}>
          <fieldset disabled={locked} className="space-y-4">
            <p className="text-sm text-ink-muted">Periode pengurus mengikuti draf: {draft.period}.</p>
            <Field id="leadership-name" label="Nama">
              <input id="leadership-name" name="name" required maxLength={160} defaultValue={member?.name} className={control} />
            </Field>
            <Field id="leadership-role" label="Jabatan">
              <input id="leadership-role" name="role" required maxLength={160} defaultValue={member?.role} className={control} />
            </Field>
            <Field id="leadership-unit" label="Unit">
              <select id="leadership-unit" value={unitId} required onChange={event => { setUnitId(event.target.value); setAssignment('core'); }} className={`${control} cursor-pointer`}>
                <option value="">Pilih unit</option>
                {document.orgUnits.filter(item => item.active || item.id === member?.unitId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field id="leadership-assignment" label="Penugasan">
              <select id="leadership-assignment" value={assignment} onChange={event => setAssignment(event.target.value as Assignment)} className={`${control} cursor-pointer`}>
                <option value="core">Pengurus inti</option>
                {unit?.scope === 'komisariat' && <option value="division">Divisi komisariat</option>}
                {unit?.scope === 'wilayah' && <option value="regional-team">Tim wilayah</option>}
              </select>
            </Field>
            {assignment === 'division' && unit?.scope === 'komisariat' && <Field id="leadership-division" label="Divisi">
              <select id="leadership-division" name="divisionId" required defaultValue={member?.divisionId ?? ''} className={`${control} cursor-pointer`}>
                <option value="">Pilih divisi</option>
                {document.divisions.filter(item => item.active || item.id === member?.divisionId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </Field>}
            {assignment === 'regional-team' && unit?.scope === 'wilayah' && <Field id="leadership-team" label="Tim wilayah">
              <select id="leadership-team" name="teamId" required defaultValue={member?.teamId ?? ''} className={`${control} cursor-pointer`}>
                <option value="">Pilih tim wilayah</option>
                {document.masterData.regionalTeams.filter(item => item.active || item.id === member?.teamId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </Field>}
            <Field id="leadership-major" label="Program studi">
              <input id="leadership-major" name="major" maxLength={160} defaultValue={member?.major} className={control} />
            </Field>
            <Field id="leadership-bio" label="Biodata singkat">
              <textarea id="leadership-bio" name="bio" rows={3} maxLength={2000} defaultValue={member?.bio} className={control} />
            </Field>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
              <input type="checkbox" checked={photoConsent} onChange={event => setPhotoConsent(event.target.checked)} className="h-5 w-5 shrink-0 cursor-pointer" />
              Pengurus sudah menyetujui publikasi foto di situs dan arsip publik.
            </label>
            <Field id="leadership-photo" label="Unggah foto" hint="PNG, JPEG, atau WebP, maksimal 500 KB. Tidak ada foto bawaan.">
              <input id="leadership-photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadPhoto} disabled={readingPhoto}
                className={`${control} cursor-pointer file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-navy-900 file:px-3 file:py-1 file:text-white`} />
            </Field>
            {photoUrl && <div className="space-y-2">
              <p className="text-sm text-ink-muted">{photoConsent ? 'Foto akan dipublikasikan setelah aktivasi.' : 'Foto belum diizinkan untuk publikasi.'}</p>
              {photoConsent && <img src={photoUrl} alt={`Foto ${member?.name ?? 'pengurus draf'}`} width={96} height={128} className="h-32 w-24 rounded-lg object-cover" />}
              <Button variant="accent" disabled={readingPhoto} onClick={() => setPhotoUrl(undefined)}>Hapus foto dari draf</Button>
            </div>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={readingPhoto || !unit}>Terapkan pengurus</Button>
              <Button variant="outline" onClick={closeEditor}>Batal</Button>
            </div>
          </fieldset>
        </form>
      </Card>}
      {draft && canEdit && <div className="space-y-2">
        <Button onClick={activate} disabled={locked || readingPhoto || Boolean(editing) || draft.members.length === 0} className="max-w-full whitespace-normal text-left">
          {activating ? 'Mengaktifkan periode...' : 'Aktifkan dan arsipkan periode lama'}
        </Button>
        {editing && <p className="text-sm text-ink-muted">Terapkan atau batalkan formulir pengurus sebelum aktivasi.</p>}
      </div>}
      <Card className="p-4 sm:p-6">
        <h3 className="text-lg font-semibold text-ink">Arsip kepengurusan</h3>
        <p className="mt-1 text-sm text-ink-muted">Arsip hanya dapat dibaca. Foto publik mengikuti persetujuan pengurus saat pengarsipan.</p>
        {document.leadership.archives.length === 0 ? <p className="mt-4 text-sm text-ink-muted">Belum ada periode yang diarsipkan.</p> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Periode kepengurusan yang diarsipkan</caption>
              <thead><tr className="border-b border-line text-ink"><th scope="col" className="p-3">Periode</th><th scope="col" className="p-3">Pengurus</th><th scope="col" className="p-3">Galeri</th></tr></thead>
              <tbody>{document.leadership.archives.map(archive => <tr key={archive.period} className="border-b border-line text-ink">
                <th scope="row" className="p-3 font-semibold">{archive.period}</th>
                <td className="p-3">{archive.members.length}</td>
                <td className="p-3"><a href="/galeri" className="inline-flex min-h-11 cursor-pointer items-center text-navy-900 underline hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-navy-900" aria-label={`Lihat galeri arsip periode ${archive.period}`}>Lihat galeri</a></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
