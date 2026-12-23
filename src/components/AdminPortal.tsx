import React, { useEffect, useState } from 'react';
import { AdminCMSPage } from './AdminCMSPage';
import { Button, Field } from './DesignSystemUI';
import { PanelSkeleton, Spinner, StatusNotice } from './FeedbackState';
import { VantaBackdrop } from './VantaBackdrop';
import { AdminUserPublic, AdminPage, PermissionAction, hasPermission } from '../utils/accessControl';
import { CmsDocument, normalizeCmsDocument, validateManagementChange } from '../utils/adminManagement';
import { cmsChanges } from '../utils/cmsChanges';
import { canRolePublish, generateSlug } from '../utils/cmsLogic';
import { normalizeAdminDocument } from '../utils/adminDocument';
import { setPostStatuses } from '../utils/adminEdits';

// Adjustable login backdrop: set VITE_LOGIN_BG_URL or replace this default image.
const LOGIN_BG_URL = import.meta.env.VITE_LOGIN_BG_URL || '/og-genbi-maluku.jpg';

export const AdminPortal: React.FC<{ onNavigate: (path: string) => void; onPublished: (document: CmsDocument) => void }> = ({ onNavigate, onPublished }) => {
  const [user, setUser] = useState<AdminUserPublic | null>(null);
  const [document, setDocument] = useState<CmsDocument | null>(null);
  const [baseline, setBaseline] = useState<CmsDocument | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editorEpoch, setEditorEpoch] = useState(0);
  const [showSkeleton, setShowSkeleton] = useState(false);
  useEffect(() => {
    if (!loading) { setShowSkeleton(false); return; }
    const timer = window.setTimeout(() => setShowSkeleton(true), 900);
    return () => window.clearTimeout(timer);
  }, [loading]);
  const [referenceDate, setReferenceDate] = useState(new Date().toISOString().slice(0, 10));

  async function loadContent() {
    const response = await fetch('/api/admin/content', { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Gagal memuat dokumen CMS.');
    const next = normalizeAdminDocument(result.data);
    setDocument(next);
    setBaseline(next);
    setVersion(result.version ?? null);
    setEditorEpoch(epoch => epoch + 1);
    if (result.source !== 'neon') setNotice('Database belum siap. Data bawaan hanya dapat ditinjau; penyimpanan membutuhkan konfigurasi server.');
  }

  async function refreshPublicContent() {
    const response = await fetch(`/api/content?updated=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) return;
    const result = await response.json();
    if (result.source === 'neon') onPublished(normalizeCmsDocument(result.data));
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch('/api/admin/me', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Layanan admin tidak tersedia.');
        if (cancelled) return;
        if (result.loggedIn && result.user) {
          setUser(result.user);
          await loadContent();
        }
      } catch {
        if (!cancelled) setError('Layanan admin tidak tersedia. Jalankan server API untuk menggunakan panel ini.');
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Gagal masuk. Server tidak merespons dengan benar. Coba lagi.');
      const session = await fetch('/api/admin/me', { cache: 'no-store' }).then(r => r.json().catch(() => ({})));
      if (!session.user) throw new Error('Sesi tidak dapat dibaca. Silakan masuk kembali.');
      setUser(session.user); setPassword('');
      await loadContent();
    } catch (err) { setError(err instanceof Error ? err.message : 'Gagal masuk.'); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Gagal keluar. Coba lagi.');
      setUser(null); setDocument(null); setBaseline(null); setPassword(''); setNotice('');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  function requestLogout() {
    if (busy) return;
    if (!dirty || window.confirm('Keluar tanpa menyimpan perubahan lokal?')) void logout();
  }

  async function reloadData() {
    if (busy) return;
    if (dirty && !window.confirm('Buang perubahan lokal dan muat data terbaru dari server?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await loadContent();
      setNotice('Data terbaru berhasil dimuat.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function update(next: CmsDocument) {
    if (!document || busy) return;
    try { validateManagementChange(document, next); setDocument(next); setError(''); setNotice('Perubahan belum disimpan ke server.'); }
    catch (err) { setError((err as Error).message); throw err; }
  }

  function change(page: AdminPage, action: PermissionAction, mutate: (next: CmsDocument) => void) {
    if (!document || !user || busy) return;
    if (!hasPermission(user, page, action)) { setError('Anda tidak memiliki izin untuk tindakan ini.'); return; }
    const next = structuredClone(document);
    mutate(next);
    try { update(next); } catch { return; }
  }

  async function save(): Promise<boolean> {
    if (!document || !baseline) return false;
    const changes = cmsChanges(baseline, document);
    if (!Object.keys(changes).length) return true;
    const response = await fetch('/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changes, version }) });
    const result = await response.json();
    if (response.status === 401) { setUser(null); throw new Error('Sesi berakhir. Silakan masuk kembali.'); }
    if (response.status === 409) throw new Error('Data server sudah berubah. Perubahan lokal tetap tersedia. Muat ulang data server sebelum menyimpan kembali.');
    if (!response.ok) throw new Error(result.error || 'Penyimpanan gagal.');
    setVersion(result.version ?? result.updatedAt ?? null);
    setBaseline(document);
    await refreshPublicContent();
    setNotice('Perubahan berhasil disimpan.');
    return true;
  }

  async function commit() {
    setBusy(true); setError(''); setNotice('');
    try { await save(); } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  async function activate() {
    setBusy(true); setError(''); setNotice('');
    try {
      if (!document || !baseline) return;
      // Save the draft first; activation uses the latest committed version, not browser-supplied archives.
      let currentVersion = version;
      const changes = cmsChanges(baseline, document);
      if (Object.keys(changes).length) {
        const saved = await fetch('/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changes, version }) });
        const result = await saved.json();
        if (!saved.ok) throw new Error(result.error || 'Draf gagal disimpan; aktivasi dibatalkan.');
        currentVersion = result.version ?? result.updatedAt;
        setVersion(currentVersion); setBaseline(document);
      }
      const response = await fetch('/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'activateLeadership', version: currentVersion }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Aktivasi gagal. Data aktif belum diubah.');
      await loadContent();
      await refreshPublicContent();
      setNotice('Kepengurusan baru aktif. Album periode lama tersedia di Galeri publik.');
    } catch (err) { setError((err as Error).message); throw err; }
    finally { setBusy(false); }
  }

  const dirty = document && baseline && Object.keys(cmsChanges(baseline, document)).length > 0;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  if (loading) return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-6 backdrop-blur-md" aria-busy="true">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <span className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-white p-3 shadow-2xl" aria-hidden="true">
          <img src="/logo-genbi.webp" alt="" width={96} height={96} className="h-full w-full object-contain" />
        </span>
        <p className="mt-5 font-display text-2xl font-bold text-white">GenBI Maluku</p>
        <p className="mt-3 flex items-center gap-3 text-sm font-medium text-white">
          <Spinner className="h-6 w-6 text-gold-500" />
          <span role="status">Memuat panel admin...</span>
        </p>
        {showSkeleton && <PanelSkeleton className="mt-6" />}
      </div>
    </main>
  );
  if (!user) return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-navy-900 px-4 py-12">
      <img src={LOGIN_BG_URL} alt="" width={1200} height={630} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-navy-900/70" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-navy-900/40 via-transparent to-navy-900/60" />
      <VantaBackdrop backgroundAlpha={0.35} className="pointer-events-none absolute inset-0 overflow-hidden" />
      <div className="relative z-10 w-full max-w-md space-y-5 rounded-2xl border border-white/35 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-8 [&_label]:text-white">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5" aria-hidden="true">
            <img src="/logo-genbi.webp" alt="" width={48} height={48} className="h-full w-full object-contain" />
          </span>
          <h1 className="text-2xl font-bold text-white">Masuk panel GenBI Maluku</h1>
        </div>
        {error && <StatusNotice tone="error">{error}</StatusNotice>}
        <form onSubmit={login} className="space-y-4">
          <Field id="admin-username" label="Username"><input id="admin-username" autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} className="min-h-11 w-full rounded-lg border border-white/40 bg-white/90 px-3 text-ink focus-visible:outline-gold-500" /></Field>
          <Field id="admin-password" label="Kata sandi"><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="min-h-11 w-full rounded-lg border border-white/40 bg-white/90 px-3 text-ink focus-visible:outline-gold-500" /></Field>
          <Button type="submit" disabled={busy}>{busy ? <><Spinner /> Memproses...</> : 'Masuk'}</Button>
        </form>
        <a href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-white hover:underline">Kembali ke situs publik</a>
      </div>
    </main>
  );

  return <div>
    {error && <StatusNotice tone="error">{error}</StatusNotice>}
    {notice && <StatusNotice tone={/berhasil/i.test(notice) ? 'success' : 'info'}>{notice}</StatusNotice>}
    {!document ? (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-sm font-medium text-ink">Dokumen CMS belum berhasil dimuat. Gunakan Muat ulang data.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reloadData} disabled={busy}>{busy ? <><Spinner /> Memproses...</> : 'Muat ulang data'}</Button>
          <Button variant="ghost" onClick={requestLogout} disabled={busy}>Keluar</Button>
        </div>
      </main>
    ) :
      <fieldset disabled={busy} className="min-w-0" aria-busy={busy}><AdminCMSPage key={editorEpoch}
        {...document} currentRole={user.role} referenceDate={referenceDate} onChangeRole={() => {}} onChangeReferenceDate={setReferenceDate} onNavigate={path => {
          if (!dirty || window.confirm('Tinggalkan panel tanpa menyimpan perubahan?')) onNavigate(path);
        }}
        management={{ document, user, onChange: update, onActivate: activate, busy }}
        canSave={Boolean(dirty)}
        onSave={commit}
        onReloadData={reloadData}
        onLogout={requestLogout}
        onUpdatePostStatus={(id, status) => change('berita', 'edit', next => {
          if (status === 'Published' && !canRolePublish(user.role)) return;
          next.posts = next.posts.map(p => p.id === id ? { ...p, status } : p);
        })}
        onUpdatePostStatuses={(ids, status) => change('berita', 'edit', next => {
          if (status === 'Published' && !canRolePublish(user.role)) return;
          next.posts = setPostStatuses(next.posts, ids, status);
        })}
        onCreatePost={post => change('berita', 'create', next => { next.posts.unshift({ ...post, id: crypto.randomUUID(), slug: generateSlug(post.title), publishedAt: referenceDate }); })}
        onUpdateScholarship={scholarship => change('beasiswa', 'edit', next => { next.scholarship = scholarship; })}
        onAddMember={member => change('pengurus', 'create', next => { next.members.unshift({ ...member, id: crypto.randomUUID() }); })}
        onUpdateMemberPhoto={(id, photoUrl) => change('pengurus', 'edit', next => { next.members = next.members.map(m => m.id === id ? { ...m, photoUrl } : m); })}
        onAddProgram={program => change('divisi-program', 'create', next => { next.programs.unshift({ ...program, id: crypto.randomUUID(), slug: generateSlug(program.title) }); })}
        onDeleteMedia={id => {
          if (!hasPermission(user, 'media', 'delete')) return { allowed: false, reason: 'Anda tidak memiliki izin hapus.' };
          const used = document.posts.some(p => document.galleryAlbums.find(a => a.id === id)?.usedByPostSlug === p.slug) || document.events.some(e => e.documentationAlbumId === id) || document.leadership.archives.some(a => a.albumId === id);
          if (used) return { allowed: false, reason: 'Album masih digunakan atau merupakan arsip kepengurusan.' };
          change('media', 'delete', next => { next.galleryAlbums = next.galleryAlbums.filter(a => a.id !== id); });
          return { allowed: true };
        }}
        onUpdateSubscriberStatus={(id, status) => change('pelanggan', 'edit', next => { next.subscribers = next.subscribers.map(s => s.id === id ? { ...s, status } : s); })}
        onDeleteSubscriber={id => change('pelanggan', 'delete', next => { next.subscribers = next.subscribers.filter(s => s.id !== id); })}
        onExportSubscribersCsv={() => {}}
      /></fieldset>}
  </div>;
};
