/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  PostItem,
  ProgramItem,
  EventItem,
  GalleryAlbum,
  MemberOfficer,
  ScholarshipAnnouncement,
  AuditLogEntry,
  ImpactStat,
  AdminRole,
  EditorialStatus,
  DivisionItem,
  OrganizationUnit,
  PartnerItem,
  NewsletterSubscriber,
  NewsletterSubscriberStatus,
} from './types';
import {
  INITIAL_POSTS,
  INITIAL_PROGRAMS,
  INITIAL_DIVISIONS,
  INITIAL_ORG_UNITS,
  INITIAL_EVENTS,
  INITIAL_GALLERY_ALBUMS,
  INITIAL_MEMBERS,
  INITIAL_SCHOLARSHIP,
  INITIAL_PARTNERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_IMPACT_STATS,
  INITIAL_NEWSLETTER_SUBSCRIBERS,
  generateSlug,
  canDeleteMediaItem,
  formatIndonesianDate,
} from './utils/cmsLogic';
import { Navbar, Footer } from './components/NavbarFooter';
import { BackToTopButton } from './components/DesignSystemUI';
import { PageTransitionShell } from './components/PageTransitionShell';
import { getThemeImageUrl } from './utils/mediaRegistry';
import {
  applyPageSeoMetadata,
  buildPageSeoMetadata,
} from './utils/seoMetadata';
import { HomePage } from './components/HomePage';

// Route-level code splitting: admin & secondary pages load on demand,
// keeping the public landing bundle small on Vercel.
const AboutPage = lazy(() =>
  import('./components/PublicPagesPart1').then((m) => ({ default: m.AboutPage }))
);
const ProgramPage = lazy(() =>
  import('./components/PublicPagesPart1').then((m) => ({ default: m.ProgramPage }))
);
const NewsPage = lazy(() =>
  import('./components/PublicPagesPart1').then((m) => ({ default: m.NewsPage }))
);
const GalleryPage = lazy(() =>
  import('./components/PublicPagesPart1').then((m) => ({ default: m.GalleryPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./components/PublicPagesPart2').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const NotFoundPage = lazy(() =>
  import('./components/PublicPagesPart2').then((m) => ({ default: m.NotFoundPage }))
);
const AdminCMSPage = lazy(() =>
  import('./components/AdminCMSPage').then((m) => ({ default: m.AdminCMSPage }))
);

class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[route] render failed:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4" role="alert">
        <h1 className="text-2xl font-bold text-ink">Halaman tidak dapat dimuat</h1>
        <p className="text-sm text-ink-muted">
          Terjadi kesalahan saat membuka halaman ini. Muat ulang halaman untuk mencoba lagi.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 min-h-11 rounded-full bg-brand-700 text-white text-sm font-semibold cursor-pointer hover:bg-brand-800"
        >
          Muat Ulang
        </button>
      </div>
    );
  }
}

const RouteFallback = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 py-16" aria-busy="true">
    <div className="h-8 w-56 rounded bg-surface animate-pulse" />
    <div className="mt-6 h-40 rounded-2xl bg-surface animate-pulse" />
    <span className="sr-only">Memuat halaman…</span>
  </div>
);

const CMS_STORAGE_KEY = 'genbi-maluku-cms-v1';

interface StoredCmsState {
  savedAt?: number;
  posts: PostItem[];
  programs: ProgramItem[];
  galleryAlbums: GalleryAlbum[];
  members: MemberOfficer[];
  scholarship: ScholarshipAnnouncement;
  auditLogs: AuditLogEntry[];
  subscribers: NewsletterSubscriber[];
}

function loadStoredCmsState(): StoredCmsState | null {
  try {
    const raw = window.localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCmsState>;
    const arraysOk =
      Array.isArray(parsed.posts) &&
      Array.isArray(parsed.programs) &&
      Array.isArray(parsed.galleryAlbums) &&
      Array.isArray(parsed.members) &&
      Array.isArray(parsed.auditLogs) &&
      Array.isArray(parsed.subscribers);
    if (!arraysOk || !parsed.scholarship) return null;
    return parsed as StoredCmsState;
  } catch {
    return null;
  }
}

function parseTargetLocation(rawPath: string): {
  pathname: string;
  hash: string;
  openScholarshipModal?: boolean;
} {
  if (!rawPath || rawPath === '/') return { pathname: '/', hash: '' };

  if (rawPath.startsWith('#')) {
    return { pathname: '', hash: rawPath.slice(1) };
  }

  const [rawPathname, rawHash = ''] = rawPath.split('#');
  const cleanPathname = rawPathname.replace(/\/+$/, '') || '/';

  // Legacy routes automatically mapped to consolidated destinations & anchors
  if (cleanPathname === '/beasiswa') {
    return {
      pathname: '/',
      hash: 'bantuan-pendidikan',
      openScholarshipModal: true,
    };
  }
  if (cleanPathname === '/anggota') {
    return { pathname: '/tentang', hash: 'pengurus-komisariat' };
  }
  if (cleanPathname === '/kontak') {
    return { pathname: '/', hash: 'kontak' };
  }

  return { pathname: cleanPathname, hash: rawHash };
}

export default function App() {
  const initialParsed = parseTargetLocation(
    `${window.location.pathname}${window.location.hash}`
  );

  const [currentPath, setCurrentPath] = useState<string>(
    initialParsed.pathname || '/'
  );
  const [pendingAnchor, setPendingAnchor] = useState<string>(
    initialParsed.hash || ''
  );
  const [transitionSettledTick, setTransitionSettledTick] = useState<number>(0);
  const isRouteExitingRef = useRef<boolean>(false);
  const pendingScrollTopRef = useRef<boolean>(false);

  const [scholarshipModalOpen, setScholarshipModalOpen] = useState<boolean>(
    Boolean(initialParsed.openScholarshipModal)
  );

  // Selected filter states for deep-navigation from HomePage
  const [selectedProgramDivision, setSelectedProgramDivision] =
    useState<string>('Semua');
  const [selectedOrgUnitId, setSelectedOrgUnitId] =
    useState<string>('unit-wilayah');

  // Single Source of Truth State shared between Admin CMS and Public Pages.
  // Loaded once from localStorage (admin edits survive reload on this browser;
  // Neon Postgres via /api/content is the shared source once DATABASE_URL is set).
  const [storedCms] = useState<StoredCmsState | null>(loadStoredCmsState);
  const [posts, setPosts] = useState<PostItem[]>(storedCms?.posts ?? INITIAL_POSTS);
  const [programs, setPrograms] = useState<ProgramItem[]>(
    storedCms?.programs ?? INITIAL_PROGRAMS
  );
  const [divisions, setDivisions] = useState<DivisionItem[]>(INITIAL_DIVISIONS);
  const [orgUnits, setOrgUnits] = useState<OrganizationUnit[]>(INITIAL_ORG_UNITS);
  const [events, setEvents] = useState<EventItem[]>(INITIAL_EVENTS);
  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>(
    storedCms?.galleryAlbums ?? INITIAL_GALLERY_ALBUMS
  );
  const [members, setMembers] = useState<MemberOfficer[]>(
    storedCms?.members ?? INITIAL_MEMBERS
  );
  const [scholarship, setScholarship] = useState<ScholarshipAnnouncement>(
    storedCms?.scholarship ?? INITIAL_SCHOLARSHIP
  );
  const [partners, setPartners] = useState<PartnerItem[]>(INITIAL_PARTNERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(
    storedCms?.auditLogs ?? INITIAL_AUDIT_LOGS
  );
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>(
    storedCms?.subscribers ?? INITIAL_NEWSLETTER_SUBSCRIBERS
  );

  // Persist admin-editable state locally so changes survive a reload.
  useEffect(() => {
    try {
      const state: StoredCmsState = {
        savedAt: Date.now(),
        posts,
        programs,
        galleryAlbums,
        members,
        scholarship,
        auditLogs,
        subscribers,
      };
      window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full/blocked: app keeps working from memory.
    }
  }, [posts, programs, galleryAlbums, members, scholarship, auditLogs, subscribers]);
  const [stats, setStats] = useState<ImpactStat[]>(INITIAL_IMPACT_STATS);

  // Shared source of truth: pull the CMS document from Neon via /api/content
  // (Vercel function). Local admin edits win while they are newer than the
  // last Neon update; any failure (offline, local dev without the function)
  // silently keeps the bundled/local state already in place.
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/content', { signal: controller.signal });
        if (!res.ok) return;
        const payload = await res.json();
        if (cancelled || payload?.source !== 'neon') return;
        const updatedAt = payload.updatedAt ? Date.parse(payload.updatedAt) : NaN;
        if (!Number.isNaN(updatedAt) && updatedAt <= (storedCms?.savedAt ?? 0)) return;
        const d = payload.data;
        if (!d || !Array.isArray(d.posts) || !d.scholarship) return;
        setPosts(d.posts);
        if (Array.isArray(d.programs)) setPrograms(d.programs);
        if (Array.isArray(d.galleryAlbums)) setGalleryAlbums(d.galleryAlbums);
        if (Array.isArray(d.members)) setMembers(d.members);
        setScholarship(d.scholarship);
        if (Array.isArray(d.auditLogs)) setAuditLogs(d.auditLogs);
        if (Array.isArray(d.subscribers)) setSubscribers(d.subscribers);
        if (Array.isArray(d.divisions) && d.divisions.length) setDivisions(d.divisions);
        if (Array.isArray(d.orgUnits) && d.orgUnits.length) {
          // Fill newer fields (e.g. jargon) from the bundled seed when the
          // stored Neon document predates them.
          setOrgUnits(
            d.orgUnits.map((u: OrganizationUnit) => ({
              ...u,
              jargon:
                u.jargon ?? INITIAL_ORG_UNITS.find((i) => i.id === u.id)?.jargon,
            }))
          );
        }
        if (Array.isArray(d.events) && d.events.length) setEvents(d.events);
        if (Array.isArray(d.partners) && d.partners.length) setPartners(d.partners);
        if (Array.isArray(d.stats) && d.stats.length) setStats(d.stats);
      } catch {
        // Intentionally silent: offline/API-down must never break the site.
      } finally {
        window.clearTimeout(timer);
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
    // Runs once on mount; storedCms is the mount-time snapshot by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Admin RBAC & Date Reference
  const [currentRole, setCurrentRole] = useState<AdminRole>('Super Admin');
  const [referenceDate, setReferenceDate] = useState<string>('2026-10-26');

  // Browser History popstate listener
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseTargetLocation(
        `${window.location.pathname}${window.location.hash}`
      );
      const nextPathname = parsed.pathname || '/';
      setCurrentPath((prevPath) => {
        if (nextPathname !== prevPath) {
          isRouteExitingRef.current = true;
          if (!parsed.hash) {
            pendingScrollTopRef.current = true;
          }
        }
        return nextPathname;
      });
      if (parsed.hash) {
        setPendingAnchor(parsed.hash);
      }
      setScholarshipModalOpen(Boolean(parsed.openScholarshipModal));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Synchronized scroll reset right at the invisible midpoint after outgoing exit finishes
  const handleRouteExitComplete = useCallback(() => {
    isRouteExitingRef.current = false;
    if (pendingScrollTopRef.current) {
      pendingScrollTopRef.current = false;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setTransitionSettledTick((tick) => tick + 1);
  }, []);

  // Scroll smoothly to any pending section anchor once the target route is mounted
  useEffect(() => {
    if (!pendingAnchor || isRouteExitingRef.current) return;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(pendingAnchor);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setPendingAnchor('');
    }, 60);
    return () => window.clearTimeout(timer);
  }, [currentPath, pendingAnchor, transitionSettledTick]);

  const handleNavigate = (targetPath: string) => {
    const parsed = parseTargetLocation(targetPath);

    // Hash-only anchor (e.g. #kontak in Footer) scrolls directly on current view
    if (!parsed.pathname && parsed.hash) {
      const el = document.getElementById(parsed.hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const nextPathname = parsed.pathname || '/';
    const nextUrl = parsed.hash
      ? `${nextPathname}#${parsed.hash}`
      : nextPathname;

    if (
      nextPathname !== currentPath ||
      window.location.hash !== (parsed.hash ? `#${parsed.hash}` : '')
    ) {
      window.history.pushState({}, '', nextUrl);
    }

    if (nextPathname !== currentPath) {
      isRouteExitingRef.current = true;
      pendingScrollTopRef.current = !parsed.hash;
      setCurrentPath(nextPathname);
    }

    if (parsed.hash) {
      setPendingAnchor(parsed.hash);
    }

    if (parsed.openScholarshipModal) {
      setScholarshipModalOpen(true);
    }
  };

  // Dynamic SEO, Open Graph, Twitter Card, Canonical URL & Schema.org JSON-LD per Page
  useEffect(() => {
    const seoMetadata = buildPageSeoMetadata({
      pathname: currentPath,
      origin: window.location.origin,
      posts,
      programs,
      divisions,
      events,
      gallery: galleryAlbums,
      orgUnits,
      members,
      scholarship,
      referenceDate,
      resolveImageUrl: getThemeImageUrl,
    });
    applyPageSeoMetadata(seoMetadata);
  }, [
    currentPath,
    posts,
    programs,
    divisions,
    events,
    galleryAlbums,
    orgUnits,
    members,
    scholarship,
    referenceDate,
  ]);

  const appendAuditLog = (
    action: string,
    targetEntity: string,
    targetTitle: string
  ) => {
    const newEntry: AuditLogEntry = {
      id: `log-${Date.now()}`,
      actor: `Pengurus (${currentRole})`,
      role: currentRole,
      action,
      targetEntity,
      targetTitle,
      timestamp: `${formatIndonesianDate(referenceDate)} WIT`,
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  const handleUpdatePostStatus = (
    postId: string,
    newStatus: EditorialStatus
  ) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === postId) {
          appendAuditLog(
            `Mengubah status artikel menjadi ${newStatus}`,
            'Posts',
            p.title
          );
          return { ...p, status: newStatus };
        }
        return p;
      })
    );
  };

  const handleCreatePost = (
    newPostData: Omit<PostItem, 'id' | 'slug' | 'publishedAt'>
  ) => {
    const created: PostItem = {
      ...newPostData,
      id: `post-${Date.now()}`,
      slug: generateSlug(newPostData.title),
      publishedAt: referenceDate,
    };
    setPosts((prev) => [created, ...prev]);
    appendAuditLog(
      `Membuat artikel baru (${created.status})`,
      'Posts',
      created.title
    );
  };

  const handleUpdateScholarship = (updated: ScholarshipAnnouncement) => {
    setScholarship(updated);
    appendAuditLog(
      `Memperbarui informasi Beasiswa (${updated.status}, Tenggat: ${updated.endsAt})`,
      'Scholarship',
      updated.batchTitle
    );
  };

  const handleAddMember = (newMemberData: Omit<MemberOfficer, 'id'>) => {
    const created: MemberOfficer = {
      ...newMemberData,
      id: `mem-${Date.now()}`,
    };
    setMembers((prev) => [created, ...prev]);
    appendAuditLog(
      `Menambahkan pengurus pada ${created.unitName}`,
      'Officers',
      created.name
    );
  };

  const handleUpdateMemberPhoto = (
    memberId: string,
    photoUrl: string | undefined
  ) => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return;
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, photoUrl } : m))
    );
    appendAuditLog(
      photoUrl
        ? `Memperbarui foto pengurus ${target.name}`
        : `Menghapus foto khusus pengurus ${target.name} (kembali ke potret bawaan)`,
      'Officers',
      target.name
    );
  };

  const handleAddProgram = (
    newProgramData: Omit<ProgramItem, 'id' | 'slug'>
  ) => {
    const created: ProgramItem = {
      ...newProgramData,
      id: `prog-${Date.now()}`,
      slug: generateSlug(newProgramData.title),
    };
    setPrograms((prev) => [created, ...prev]);
    appendAuditLog(
      `Menambahkan program kerja pada Divisi ${created.divisionName}`,
      'Programs',
      created.title
    );
  };

  const handleDeleteMedia = (mediaId: string) => {
    const target = galleryAlbums.find((g) => g.id === mediaId);
    if (!target) return { allowed: false, reason: 'Album media tidak ditemukan.' };
    const check = canDeleteMediaItem(target, posts);
    if (!check.allowed) {
      return check;
    }
    setGalleryAlbums((prev) => prev.filter((g) => g.id !== mediaId));
    appendAuditLog('Menghapus album media galeri', 'Media', target.title);
    return { allowed: true };
  };

  const handleUpdateSubscriberStatus = (
    subscriberId: string,
    newStatus: NewsletterSubscriberStatus
  ) => {
    setSubscribers((prev) =>
      prev.map((sub) => {
        if (sub.id === subscriberId) {
          appendAuditLog(
            `Mengubah status pelanggan menjadi ${newStatus}`,
            'Newsletter',
            sub.email
          );
          return { ...sub, status: newStatus };
        }
        return sub;
      })
    );
  };

  const handleDeleteSubscriber = (subscriberId: string) => {
    const target = subscribers.find((sub) => sub.id === subscriberId);
    if (!target) return;
    setSubscribers((prev) => prev.filter((sub) => sub.id !== subscriberId));
    appendAuditLog(
      'Menghapus pelanggan buletin',
      'Newsletter',
      target.email
    );
  };

  const handleExportSubscribersCsv = (exportedCount: number) => {
    appendAuditLog(
      `Mengekspor ${exportedCount} data pelanggan buletin ke CSV`,
      'Newsletter',
      'Daftar Pelanggan Buletin'
    );
  };

  const handleResetCmsData = () => {
    setPosts(INITIAL_POSTS);
    setPrograms(INITIAL_PROGRAMS);
    setGalleryAlbums(INITIAL_GALLERY_ALBUMS);
    setMembers(INITIAL_MEMBERS);
    setScholarship(INITIAL_SCHOLARSHIP);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setSubscribers(INITIAL_NEWSLETTER_SUBSCRIBERS);
    try {
      window.localStorage.removeItem(CMS_STORAGE_KEY);
    } catch {
      // ignore
    }
    appendAuditLog('Memulihkan data CMS ke bawaan awal', 'System', 'Data CMS');
  };

  // Route matching logic
  const renderRouteView = () => {
    if (currentPath === '/') {
      return (
        <HomePage
          posts={posts}
          programs={programs}
          divisions={divisions}
          events={events}
          galleryAlbums={galleryAlbums}
          scholarship={scholarship}
          stats={stats}
          orgUnits={orgUnits}
          members={members}
          partners={partners}
          referenceDate={referenceDate}
          scholarshipModalOpen={scholarshipModalOpen}
          onOpenScholarshipModal={() => setScholarshipModalOpen(true)}
          onCloseScholarshipModal={() => setScholarshipModalOpen(false)}
          onNavigate={handleNavigate}
          onSelectDivisionProgram={(divName) =>
            setSelectedProgramDivision(divName)
          }
          onSelectUnitTab={(unitId) => setSelectedOrgUnitId(unitId)}
        />
      );
    }

    if (currentPath === '/tentang') {
      return (
        <AboutPage
          members={members}
          orgUnits={orgUnits}
          selectedUnitId={selectedOrgUnitId}
          onSelectUnitId={setSelectedOrgUnitId}
          onNavigate={handleNavigate}
        />
      );
    }

    if (currentPath === '/program') {
      return (
        <ProgramPage
          programs={programs}
          divisions={divisions}
          selectedDivision={selectedProgramDivision}
          onSelectDivision={setSelectedProgramDivision}
          onNavigate={handleNavigate}
        />
      );
    }

    if (currentPath === '/berita' || currentPath.startsWith('/berita/')) {
      const slug = currentPath.startsWith('/berita/')
        ? currentPath.replace('/berita/', '')
        : null;
      return (
        <NewsPage
          posts={posts}
          events={events}
          articleSlug={slug}
          referenceDate={referenceDate}
          onNavigate={handleNavigate}
        />
      );
    }

    if (currentPath === '/galeri') {
      return <GalleryPage galleryAlbums={galleryAlbums} onNavigate={handleNavigate} />;
    }

    if (currentPath === '/privasi') {
      return <PrivacyPolicyPage onNavigate={handleNavigate} />;
    }

    if (currentPath === '/admin') {
      return (
        <AdminCMSPage
          posts={posts}
          programs={programs}
          divisions={divisions}
          orgUnits={orgUnits}
          members={members}
          galleryAlbums={galleryAlbums}
          scholarship={scholarship}
          auditLogs={auditLogs}
          subscribers={subscribers}
          currentRole={currentRole}
          referenceDate={referenceDate}
          onChangeRole={setCurrentRole}
          onChangeReferenceDate={setReferenceDate}
          onUpdatePostStatus={handleUpdatePostStatus}
          onCreatePost={handleCreatePost}
          onUpdateScholarship={handleUpdateScholarship}
          onAddMember={handleAddMember}
          onUpdateMemberPhoto={handleUpdateMemberPhoto}
          onAddProgram={handleAddProgram}
          onDeleteMedia={handleDeleteMedia}
          onUpdateSubscriberStatus={handleUpdateSubscriberStatus}
          onDeleteSubscriber={handleDeleteSubscriber}
          onExportSubscribersCsv={handleExportSubscribersCsv}
          events={events}
          partners={partners}
          stats={stats}
          onResetData={handleResetCmsData}
          onNavigate={handleNavigate}
        />
      );
    }

    return (
      <NotFoundPage currentPath={currentPath} onNavigate={handleNavigate} />
    );
  };

  // The admin panel is a separate app shell: no public navbar/footer there.
  const isAdminRoute = currentPath === '/admin';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-paper text-ink">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Lewati ke konten utama
        </a>
        {!isAdminRoute && (
          <Navbar currentPath={currentPath} onNavigate={handleNavigate} />
        )}
        <main
          id="konten-utama"
          className={`flex-1 ${isAdminRoute ? 'bg-surface' : 'bg-paper'}`}
        >
          <PageTransitionShell
            routeKey={currentPath}
            onExitComplete={handleRouteExitComplete}
          >
            <RouteErrorBoundary>
              <Suspense fallback={<RouteFallback />}>{renderRouteView()}</Suspense>
            </RouteErrorBoundary>
          </PageTransitionShell>
        </main>
        {!isAdminRoute && (
          <>
            <Footer
              orgUnits={orgUnits}
              onNavigate={handleNavigate}
              onSelectUnitTab={(unitId) => setSelectedOrgUnitId(unitId)}
            />
            <div
              aria-hidden="true"
              className="h-[calc(3.5rem+env(safe-area-inset-bottom))] bg-navy-900 lg:hidden"
            />
            <BackToTopButton />
          </>
        )}
      </div>
    </MotionConfig>
  );
}
