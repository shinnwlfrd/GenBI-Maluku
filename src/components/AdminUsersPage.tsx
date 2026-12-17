import React, { useEffect, useRef, useState } from 'react';
import type { AdminRole } from '../types';
import { ADMIN_PAGES, type AdminUserPublic, type PermissionAction } from '../utils/accessControl';
import { setUserPermission } from '../utils/userPermissions';
import { Button, Card, Field } from './DesignSystemUI';
import { Spinner, StatusNotice } from './FeedbackState';

const ROLES: AdminRole[] = [
  'Super Admin', 'Admin Konten', 'Editor', 'Author',
  'Media Manager', 'Event Coordinator', 'Viewer/Auditor',
];
const ACTIONS: { id: PermissionAction; label: string }[] = [
  { id: 'view', label: 'Lihat' },
  { id: 'create', label: 'Tambah' },
  { id: 'edit', label: 'Ubah' },
  { id: 'delete', label: 'Hapus' },
];
const inputClass = 'min-h-11 w-full rounded-lg border border-ink-muted bg-white px-3 py-2 text-sm text-ink focus:border-navy-900 disabled:cursor-not-allowed disabled:opacity-60';

interface UserDraft {
  username: string;
  name: string;
  password: string;
  role: AdminRole;
  active: boolean;
  permissions: AdminUserPublic['permissions'];
  revision?: number;
}

const emptyDraft = (): UserDraft => ({
  username: '', name: '', password: '', role: 'Viewer/Auditor',
  active: true, permissions: {},
});

const UserForm: React.FC<{
  draft: UserDraft;
  editing: boolean;
  saving: boolean;
  error: string;
  onChange: (draft: UserDraft) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onReload?: () => void;
}> = ({ draft, editing, saving, error, onChange, onSubmit, onCancel, onReload }) => {
  const errorRef = useRef<HTMLParagraphElement>(null);
  const prefix = editing ? 'edit-user' : 'create-user';

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  return (
    <form onSubmit={onSubmit} aria-labelledby={`${prefix}-heading`} className="space-y-5">
      <h3 id={`${prefix}-heading`} className="text-lg font-bold text-navy-900">
        {editing ? 'Ubah pengguna' : 'Tambah pengguna'}
      </h3>
      {error && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-brand-100 p-3 text-sm text-brand-700">
          {error}
        </p>
      )}
      {onReload && (
        <Button variant="outline" onClick={onReload} disabled={saving} className="disabled:cursor-not-allowed">
          Muat ulang pengguna
        </Button>
      )}
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <legend className="sr-only">Identitas dan akses pengguna</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${prefix}-name`} label="Nama lengkap">
            <input id={`${prefix}-name`} name="name" required maxLength={120} value={draft.name}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
              autoComplete="off" className={inputClass} />
          </Field>
          <Field id={`${prefix}-username`} label="Username">
            <input id={`${prefix}-username`} name="username" required minLength={3} maxLength={64}
              pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,63}" value={draft.username}
              title="3–64 karakter. Mulai dengan huruf atau angka; gunakan huruf, angka, titik, garis bawah, atau tanda hubung."
              aria-describedby={`${prefix}-username-help`}
              onChange={(event) => onChange({ ...draft, username: event.target.value })}
              autoComplete="off" autoCapitalize="none" spellCheck={false} className={inputClass} />
            <p id={`${prefix}-username-help`} className="text-xs text-ink-muted">
              3–64 karakter: huruf, angka, titik, garis bawah, atau tanda hubung. Username admin dan bootstrap dicadangkan.
            </p>
          </Field>
          <Field id={`${prefix}-password`} label={editing ? 'Kata sandi baru (opsional)' : 'Kata sandi'}>
            <input id={`${prefix}-password`} name="password" type="password" required={!editing}
              minLength={12} maxLength={1024} value={draft.password} autoComplete="new-password"
              aria-describedby={`${prefix}-password-help`}
              onChange={(event) => onChange({ ...draft, password: event.target.value })}
              className={inputClass} />
            <p id={`${prefix}-password-help`} className="text-xs text-ink-muted">
              {editing ? 'Kosongkan jika tidak diubah. Kata sandi baru minimal 12 karakter.' : 'Minimal 12 karakter.'}
            </p>
          </Field>
          <Field id={`${prefix}-role`} label="Peran">
            <select id={`${prefix}-role`} name="role" value={draft.role}
              onChange={(event) => onChange({ ...draft, role: event.target.value as AdminRole })}
              className={inputClass}>
              {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </Field>
        </div>
        <label className="flex min-h-11 w-fit items-center gap-3 rounded-lg px-2 text-sm font-semibold hover:bg-surface">
          <input type="checkbox" name="active" checked={draft.active}
            onChange={(event) => onChange({ ...draft, active: event.target.checked })}
            className="h-5 w-5 accent-navy-900" />
          Akun aktif
        </label>
        <fieldset className="min-w-0 space-y-3">
          <legend className="text-sm font-bold text-navy-900">Akses per halaman</legend>
          {draft.role === 'Super Admin' ? (
            <p className="rounded-lg bg-navy-100 p-4 text-sm text-navy-900">
              Super Admin memiliki akses penuh ke semua halaman. Matriks akses tidak digunakan untuk peran ini.
            </p>
          ) : (
            <>
              <p className="text-sm text-ink-muted">
                Izin tambah, ubah, dan hapus menyertakan izin lihat. Menonaktifkan lihat menghapus semua izin pada halaman tersebut.
              </p>
              <div className="divide-y divide-line rounded-lg border border-line">
                {ADMIN_PAGES.map((page) => (
                  <fieldset key={page.id} className="min-w-0 p-3 sm:p-4">
                    <legend className="px-1 text-sm font-semibold text-ink">{page.label}</legend>
                    {page.id === 'users' && (
                      <p id={`${prefix}-users-note`} className="mb-2 text-sm text-ink-muted">
                        Hanya Super Admin yang dapat mengelola akun pengguna. Izin ini tidak dapat diberikan kepada peran lain.
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ACTIONS.map((action) => (
                        <label key={action.id} className={`flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm ${page.id === 'users' ? 'cursor-not-allowed opacity-60' : 'hover:bg-surface active:bg-navy-100'}`}>
                          <input type="checkbox"
                            disabled={page.id === 'users'}
                            checked={page.id !== 'users' && (draft.permissions[page.id]?.includes(action.id) ?? false)}
                            aria-describedby={page.id === 'users' ? `${prefix}-users-note` : undefined}
                            aria-label={`${action.label}: ${page.label}`}
                            onChange={(event) => onChange({
                              ...draft,
                              permissions: setUserPermission(draft.permissions, page.id, action.id, event.target.checked),
                            })}
                            className="h-5 w-5 shrink-0 accent-navy-900" />
                          {action.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            </>
          )}
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={saving} className="disabled:cursor-not-allowed">
            {saving ? <><Spinner /> Menyimpan...</> : editing ? 'Simpan perubahan' : 'Buat pengguna'}
          </Button>
          <Button variant="outline" onClick={onCancel} disabled={saving} className="disabled:cursor-not-allowed">
            Batal
          </Button>
        </div>
      </fieldset>
    </form>
  );
};

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [editor, setEditor] = useState<string | null>(null);
  const [draft, setDraft] = useState<UserDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    fetch('/api/admin/users', {
      signal: controller.signal, credentials: 'same-origin', cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('users-load');
        const data = await response.json();
        if (!Array.isArray(data.users)) throw new Error('users-response');
        if (!controller.signal.aborted) setUsers(data.users);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadError('Daftar pengguna tidak dapat dimuat. Coba lagi atau periksa sesi masuk Anda.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (editor !== null) editorRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [editor]);

  const closeEditor = () => {
    setEditor(null);
    setDraft(emptyDraft());
    setRequestError('');
    setConflict(false);
  };

  const reloadUsers = () => {
    if (savingRef.current) return;
    closeEditor();
    setNotice('');
    setLoading(true);
    setReload((value) => value + 1);
  };

  const openEditor = (user?: AdminUserPublic) => {
    setRequestError('');
    setConflict(false);
    setNotice('');
    setDraft(user ? {
      username: user.username, name: user.name, password: '', role: user.role,
      active: user.active, permissions: setUserPermission(user.permissions, 'users', 'view', false),
      revision: user.revision,
    } : emptyDraft());
    setEditor(user ? user.id : 'create');
  };

  const mutate = async (body: Record<string, unknown>, successMessage: string) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setRequestError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (response.status === 409) {
        setConflict(true);
        setRequestError('Data pengguna berubah atau username sudah digunakan. Muat ulang pengguna sebelum mencoba lagi. Memuat ulang akan membatalkan perubahan yang belum disimpan.');
        return;
      }
      if (!response.ok) throw new Error('users-save');
      const data = await response.json();
      if (!Array.isArray(data.users)) throw new Error('users-response');
      setUsers(data.users);
      closeEditor();
      setNotice(successMessage);
    } catch {
      setRequestError('Perubahan tidak dapat disimpan. Periksa data, izin akses, dan koneksi Anda, lalu coba lagi.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const submitUser = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editor === null || savingRef.current) return;
    const { password, ...details } = draft;
    void mutate({
      action: editor === 'create' ? 'create' : 'update',
      ...(editor === 'create' ? {} : { id: editor }),
      ...details,
      ...(password ? { password } : {}),
    }, editor === 'create' ? 'Pengguna berhasil dibuat.' : 'Perubahan pengguna berhasil disimpan.');
  };

  const deleteUser = (user: AdminUserPublic) => {
    if (savingRef.current || !window.confirm(`Hapus pengguna "${user.username}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    void mutate({ action: 'delete', id: user.id, revision: user.revision }, 'Pengguna berhasil dihapus.');
  };

  const form = (
    <div ref={editorRef}>
      <UserForm draft={draft} editing={editor !== 'create'} saving={saving}
        error={requestError} onChange={setDraft} onSubmit={submitUser} onCancel={closeEditor}
        onReload={conflict ? reloadUsers : undefined} />
    </div>
  );

  return (
    <section aria-labelledby="admin-users-heading" className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h2 id="admin-users-heading" className="text-2xl font-bold text-navy-900">Pengguna dan akses</h2>
          <p className="max-w-2xl text-sm text-ink-muted">Kelola akun admin, status aktif, dan izin pada setiap halaman.</p>
        </div>
        {editor === null && !loading && !loadError && (
          <Button onClick={() => openEditor()} disabled={saving} className="disabled:cursor-not-allowed">Tambah pengguna</Button>
        )}
      </div>
      {notice && <StatusNotice tone="success">{notice}</StatusNotice>}
      {requestError && editor === null && (
        <div className="space-y-3">
          <StatusNotice tone="error">{requestError}</StatusNotice>
          {conflict && (
            <Button variant="outline" onClick={reloadUsers} disabled={saving} className="disabled:cursor-not-allowed">
              Muat ulang pengguna
            </Button>
          )}
        </div>
      )}
      {loading ? (
        <p role="status" className="flex items-center gap-3 py-8 text-sm text-ink-muted">
          <Spinner className="h-5 w-5" />
          Memuat pengguna...
        </p>
      ) : loadError ? (
        <Card className="space-y-4 p-5">
          <StatusNotice tone="error">{loadError}</StatusNotice>
          <Button variant="outline" onClick={reloadUsers}>Muat ulang pengguna</Button>
        </Card>
      ) : (
        <>
          {editor === 'create' && <Card className="p-4 sm:p-6">{form}</Card>}
          {users.length === 0 ? (
            <Card className="p-6">
              <p className="font-semibold text-ink">Belum ada pengguna.</p>
              <p className="mt-2 text-sm text-ink-muted">Gunakan Tambah pengguna untuk membuat akun admin.</p>
            </Card>
          ) : (
            <ul className="space-y-4">
              {users.map((user) => {
                const bootstrap = user.id === 'bootstrap';
                return (
                  <li key={user.id}>
                    <Card className="min-w-0 p-4 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <h3 className="break-words text-base font-bold text-ink">{user.name}</h3>
                          <p className="break-all text-sm text-ink-muted">{user.username}</p>
                          <p className="text-sm text-ink">{user.role} · {user.active ? 'Aktif' : 'Nonaktif'}</p>
                          {user.role === 'Super Admin' && <p className="text-sm font-semibold text-navy-900">Akses penuh ke semua halaman</p>}
                          {bootstrap && (
                            <p className="max-w-xl text-sm text-ink-muted">Akun bootstrap dikelola melalui konfigurasi server dan tidak dapat diubah atau dihapus di sini.</p>
                          )}
                        </div>
                        {!bootstrap && editor === null && (
                          <div className="flex flex-wrap gap-2">
                            <Button variant="outline" onClick={() => openEditor(user)} disabled={saving}
                              aria-label={`Ubah pengguna ${user.username}`} className="disabled:cursor-not-allowed">Ubah</Button>
                            <Button variant="accent" onClick={() => deleteUser(user)} disabled={saving}
                              aria-label={`Hapus pengguna ${user.username}`} className="disabled:cursor-not-allowed">Hapus</Button>
                          </div>
                        )}
                      </div>
                      {editor === user.id && <div className="mt-5 border-t border-line pt-5">{form}</div>}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
};
