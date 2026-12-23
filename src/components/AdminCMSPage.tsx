import React, { useEffect, useRef, useState } from 'react';
import { CmsDocument, memberGroupLabel } from '../utils/adminManagement';
import { AdminUserPublic, hasPermission, AdminPage } from '../utils/accessControl';
import { AdminMasterData } from './AdminMasterData';
import { VantaBackdrop } from './VantaBackdrop';
import { AdminLeadership } from './AdminLeadership';
import { AdminAgenda } from './AdminAgenda';
import { AdminUsersPage } from './AdminUsersPage';
import {
  PostItem,
  ProgramItem,
  MemberOfficer,
  ScholarshipAnnouncement,
  AuditLogEntry,
  AdminRole,
  EditorialStatus,
  CategoryBadge,
  DivisionItem,
  OrganizationUnit,
  CanonicalDivisionName,
  GalleryAlbum,
  OfficerPortraitKey,
  VisualTheme,
  NewsletterSubscriber,
  NewsletterSubscriberStatus,
  EventItem,
  PartnerItem,
  ImpactStat,
} from '../types';
import {
  AppLink,
  BadgeKategori,
  Button,
  Card,
  FadeInUp,
  Field,
  KonfirmasiModal,
  LazyImage,
  OfficerAvatar,
  SectionBand,
} from './DesignSystemUI';
import { getPostImageUrl, getThemeBlurDataUrl } from '../utils/mediaRegistry';
import { downscalePhoto, isSupportedPhotoFile } from '../utils/imageUpload';
import { Spinner, StatusNotice } from './FeedbackState';
import {
  canRolePublish,
  canRoleManageDivisions,
  canDeleteMediaItem,
  generateSlug,
  formatIndonesianDate,
  filterNewsletterSubscribers,
  buildNewsletterCsvContent,
} from '../utils/cmsLogic';
import {
  FileText,
  Briefcase,
  LayoutDashboard,
  Database,
  Award,
  Users,
  History,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Image as ImageIcon,
  Info,
  Trash2,
  Mail,
  Search,
  Download,
  RefreshCw,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface AdminCMSPageProps {
  management?: {
    document: CmsDocument;
    user: AdminUserPublic;
    onChange: (document: CmsDocument) => void;
    onActivate: () => Promise<void>;
    busy: boolean;
  };
  posts: PostItem[];
  programs: ProgramItem[];
  divisions: DivisionItem[];
  orgUnits: OrganizationUnit[];
  members: MemberOfficer[];
  galleryAlbums: GalleryAlbum[];
  scholarship: ScholarshipAnnouncement;
  auditLogs: AuditLogEntry[];
  subscribers: NewsletterSubscriber[];
  events?: EventItem[];
  partners?: PartnerItem[];
  stats?: ImpactStat[];
  currentRole: AdminRole;
  referenceDate: string;
  onChangeRole: (role: AdminRole) => void;
  onChangeReferenceDate: (dateStr: string) => void;
  onUpdatePostStatus: (postId: string, newStatus: EditorialStatus) => void;
  onUpdatePostStatuses?: (postIds: string[], newStatus: EditorialStatus) => void;
  onCreatePost: (newPost: Omit<PostItem, 'id' | 'slug' | 'publishedAt'>) => void;
  onUpdateScholarship: (updated: ScholarshipAnnouncement) => void;
  onAddMember: (member: Omit<MemberOfficer, 'id'>) => void;
  onUpdateMemberPhoto?: (memberId: string, photoUrl: string | undefined) => void;
  onAddProgram: (program: Omit<ProgramItem, 'id' | 'slug'>) => void;
  onDeleteMedia: (mediaId: string) => { allowed: boolean; reason?: string };
  onUpdateSubscriberStatus: (
    subscriberId: string,
    newStatus: NewsletterSubscriberStatus
  ) => void;
  onDeleteSubscriber: (subscriberId: string) => void;
  onExportSubscribersCsv: (exportedCount: number) => void;
  onResetData?: () => void;
  canSave?: boolean;
  onSave?: () => void;
  onReloadData?: () => void;
  onLogout?: () => void;
  onNavigate: (path: string) => void;
}

type AdminTab =
  | 'dashboard'
  | 'master'
  | 'users'
  | 'agenda'
  | 'berita'
  | 'divisi-program'
  | 'beasiswa'
  | 'pengurus'
  | 'media'
  | 'pelanggan'
  | 'audit';

const POST_DRAFT_KEY = 'genbi-post-draft-v1';

interface PostDraft {
  title?: string;
  summary?: string;
  content?: string;
  category?: CategoryBadge;
  unitId?: string;
  author?: string;
  imageTheme?: VisualTheme;
  imageUrl?: string;
}

function loadPostDraft(key = POST_DRAFT_KEY): PostDraft {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as PostDraft) : {};
  } catch {
    return {};
  }
}

const MemberPhotoEditor: React.FC<{
  member: MemberOfficer;
  onSave: (memberId: string, photoUrl: string | undefined) => void;
}> = ({ member, onSave }) => {
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSupportedPhotoFile(file)) {
      setError('Pilih foto PNG, JPEG, atau WebP berukuran maksimal 10 MB.');
      return;
    }
    try {
      setError('');
      onSave(member.id, await downscalePhoto(file));
    } catch {
      setError('Gagal membaca berkas gambar.');
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-11 shrink-0 cursor-pointer rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
        >
          Unggah Foto
        </button>
        {member.photoUrl && (
          <button
            type="button"
            onClick={() => onSave(member.id, undefined)}
            className="min-h-11 shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-danger hover:underline"
          >
            Hapus Foto
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleUpload}
          className="sr-only"
          aria-label={`Unggah foto ${member.name}`}
        />
      </div>
      {member.photoUrl && !member.photoConsent && (
        <p className="text-xs font-medium text-ink-muted">
          Foto tersimpan, tetapi belum ditampilkan karena persetujuan publikasi belum aktif.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

export const AdminCMSPage: React.FC<AdminCMSPageProps> = ({
  management,
  posts,
  programs,
  divisions,
  orgUnits,
  members,
  galleryAlbums,
  scholarship,
  auditLogs,
  subscribers,
  events,
  partners,
  stats,
  currentRole,
  referenceDate,
  onChangeRole,
  onChangeReferenceDate,
  onUpdatePostStatus,
  onUpdatePostStatuses,
  onCreatePost,
  onUpdateScholarship,
  onAddMember,
  onUpdateMemberPhoto,
  onAddProgram,
  onDeleteMedia,
  onUpdateSubscriberStatus,
  onDeleteSubscriber,
  onExportSubscribersCsv,
  onResetData,
  canSave,
  onSave,
  onReloadData,
  onLogout,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const can = (page: AdminPage, action: 'view' | 'create' | 'edit' | 'delete' = 'view') =>
    !management || hasPermission(management.user, page, action);
  const [syncOpen, setSyncOpen] = useState(false);
  const [adminNavScrolling, setAdminNavScrolling] = useState(false);
  const adminNavScrollTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (adminNavScrollTimer.current !== null) window.clearTimeout(adminNavScrollTimer.current);
  }, []);
  const handleAdminNavScroll = () => {
    setAdminNavScrolling(true);
    if (adminNavScrollTimer.current !== null) window.clearTimeout(adminNavScrollTimer.current);
    adminNavScrollTimer.current = window.setTimeout(() => setAdminNavScrolling(false), 700);
  };
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    if (!mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileNavOpen]);
  const selectAdminTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  // New Article State (restored from the autosaved draft, if any)
  const draftKey = `${POST_DRAFT_KEY}:${management?.user.id ?? 'local'}`;
  const [postDraft] = useState<PostDraft>(() => loadPostDraft(draftKey));
  const [newTitle, setNewTitle] = useState(postDraft.title ?? '');
  const [newSummary, setNewSummary] = useState(postDraft.summary ?? '');
  const [newContent, setNewContent] = useState(postDraft.content ?? '');
  const [newCategory, setNewCategory] = useState<CategoryBadge>(
    postDraft.category ?? 'Pendidikan'
  );
  const [newUnitId, setNewUnitId] = useState<string>(postDraft.unitId ?? 'unit-wilayah');
  const [newAuthor, setNewAuthor] = useState(postDraft.author ?? management?.user.name ?? '');
  const [newImageTheme, setNewImageTheme] = useState<VisualTheme>(
    postDraft.imageTheme ?? 'coastal'
  );
  const [newImageUrl, setNewImageUrl] = useState(postDraft.imageUrl ?? '');
  const [beritaImageError, setBeritaImageError] = useState('');
  const beritaImageRef = useRef<HTMLInputElement>(null);
  const [postFeedback, setPostFeedback] = useState('');
  const newsCategories = management?.document.masterData.newsCategories ?? divisions.map(d => d.name);
  useEffect(() => {
    if (!newsCategories.includes(newCategory)) setNewCategory(newsCategories[0] ?? '');
  }, [newsCategories.join('|'), newCategory]);

  // Bulk selection for the article list
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<EditorialStatus>('Archived');

  // Audit log pagination (latest first; expand on demand)
  const [auditShowAll, setAuditShowAll] = useState(false);

  // Autosave the article draft so an accidental reload never loses writing.
  useEffect(() => {
    try {
      const draft: PostDraft = {
        title: newTitle,
        summary: newSummary,
        content: newContent,
        category: newCategory,
        unitId: newUnitId,
        author: newAuthor,
        imageTheme: newImageTheme,
        imageUrl: newImageUrl,
      };
      window.localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Storage unavailable: editing continues in memory.
    }
  }, [
    newTitle,
    newSummary,
    newContent,
    newCategory,
    newUnitId,
    newAuthor,
    newImageTheme,
    newImageUrl,
  ]);

  // New Member State (2-Tier: Wilayah vs Komisariat)
  const [memUnitId, setMemUnitId] = useState<string>('unit-wilayah');
  const [memName, setMemName] = useState('');
  const [memRole, setMemRole] = useState('');
  const [memDivision, setMemDivision] = useState<CanonicalDivisionName | 'Pengurus Inti'>(
    'Pendidikan'
  );
  const [memAssignment, setMemAssignment] = useState<'core' | 'division' | 'regional-team'>('core');
  const [memTeam, setMemTeam] = useState('');
  const [memConsent, setMemConsent] = useState(false);
  const [memMajor, setMemMajor] = useState('');
  const [memBio, setMemBio] = useState('');
  const [memPortraitKey, setMemPortraitKey] = useState<OfficerPortraitKey>('ketua-pria');
  const [memPhotoUrl, setMemPhotoUrl] = useState('');
  const [memPhotoError, setMemPhotoError] = useState('');
  const memPhotoRef = useRef<HTMLInputElement>(null);
  const [memFeedback, setMemFeedback] = useState('');
  const [memberSearch, setMemberSearch] = useState('');

  // New Program State (Bound strictly to the 5 canonical master divisions)
  const [progTitle, setProgTitle] = useState('');
  const [progDivision, setProgDivision] = useState<CanonicalDivisionName>('Pendidikan');
  const [progThemes, setProgThemes] = useState('');
  const [progSummary, setProgSummary] = useState('');
  const [progObjective, setProgObjective] = useState('');
  const [progMetric, setProgMetric] = useState('');
  const [progFeedback, setProgFeedback] = useState('');

  // Media Delete Feedback
  const [mediaMessage, setMediaMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Newsletter Subscribers Review & Export State
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [subscriberStatusFilter, setSubscriberStatusFilter] = useState<
    'Semua' | NewsletterSubscriberStatus
  >('Semua');
  const [subscriberFeedback, setSubscriberFeedback] = useState<string>('');
  const [subscriberPage, setSubscriberPage] = useState(1);
  const [pendingDeleteSubscriber, setPendingDeleteSubscriber] =
    useState<NewsletterSubscriber | null>(null);
  const [pendingReset, setPendingReset] = useState(false);

  // Server sync session + write-back state
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const [serverLoggedIn, setServerLoggedIn] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (management) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/me');
        if (!res.ok) throw new Error('unavailable');
        const data = await res.json();
        if (!cancelled) {
          setServerConfigured(Boolean(data.configured));
          setServerLoggedIn(Boolean(data.loggedIn));
        }
      } catch {
        if (!cancelled) setServerConfigured(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal masuk.');
      setServerLoggedIn(true);
      setAdminPassword('');
      setSyncMessage({ type: 'success', text: 'Berhasil masuk ke sesi admin server.' });
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal masuk.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Cookie clearing is best-effort; local state resets regardless.
    }
    setServerLoggedIn(false);
    setSyncMessage({ type: 'success', text: 'Sesi admin server diakhiri.' });
  };

  const handleSyncToServer = async () => {
    setSyncBusy(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: {
            posts,
            programs,
            divisions,
            orgUnits,
            events: events ?? [],
            galleryAlbums,
            members,
            scholarship,
            partners: partners ?? [],
            auditLogs,
            stats: stats ?? [],
            subscribers,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setServerLoggedIn(false);
        throw new Error('Sesi admin berakhir. Silakan masuk kembali.');
      }
      if (!res.ok) throw new Error(data.error || 'Sinkronisasi gagal.');
      setSyncMessage({
        type: 'success',
        text: `Perubahan tersimpan${data.updatedAt ? ` (diperbarui ${formatIndonesianDate(String(data.updatedAt).slice(0, 10))})` : ''} dan kini berlaku untuk semua pengunjung.`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Sinkronisasi gagal.',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  // Article list search & status filter
  const [postSearch, setPostSearch] = useState('');
  const [postStatusFilter, setPostStatusFilter] = useState<
    'Semua' | EditorialStatus
  >('Semua');
  const filteredPosts = posts.filter((p) => {
    const matchesStatus =
      postStatusFilter === 'Semua' || p.status === postStatusFilter;
    const q = postSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const togglePostSelection = (postId: string) => {
    setSelectedPostIds((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredPosts.map((p) => p.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedPostIds.includes(id));
    setSelectedPostIds(allSelected ? [] : filteredIds);
  };

  const handleBulkApplyStatus = () => {
    const actionableIds = selectedPostIds.filter((id) =>
      filteredPosts.some((p) => p.id === id)
    );
    if (actionableIds.length === 0) return;
    if (onUpdatePostStatuses) onUpdatePostStatuses(actionableIds, bulkStatus);
    else actionableIds.forEach((id) => onUpdatePostStatus(id, bulkStatus));
    setSelectedPostIds([]);
    setPostFeedback(
      `Status ${actionableIds.length} artikel terpilih diubah menjadi ${bulkStatus}.`
    );
  };

  const userCanPublish = canRolePublish(currentRole);
  const userIsSuperAdmin = canRoleManageDivisions(currentRole);

  const handleAddPostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('berita', 'create')) { setPostFeedback('Anda tidak memiliki izin menambah berita.'); return; }
    if (!newsCategories.includes(newCategory)) { setPostFeedback('Pilih kategori berita dari Master data.'); return; }
    if (!newTitle.trim() || !newSummary.trim()) return;

    const initialStatus: EditorialStatus = userCanPublish ? 'Published' : 'Draft';
    const selectedUnit =
      orgUnits.find((u) => u.id === newUnitId) || orgUnits[0];

    onCreatePost({
      title: newTitle.trim(),
      summary: newSummary.trim(),
      content: [
        newContent.trim() ||
          'Laporan kegiatan resmi yang didokumentasikan oleh tim redaksi GenBI Maluku bersama komisariat kampus mitra.',
      ],
      category: newCategory,
      author: newAuthor.trim() || 'Tim Redaksi GenBI',
      authorRole: `Pengurus (${currentRole})`,
      readTimeMinutes: 4,
      status: initialStatus,
      featured: true,
      unitId: selectedUnit.id,
      unitLabel: selectedUnit.name,
      imageCaption: `Dokumentasi kegiatan ${newTitle.trim()} oleh GenBI Maluku.`,
      imageTheme: newImageTheme,
      imageUrl: newImageUrl.trim() || undefined,
    });

    setNewTitle('');
    setNewSummary('');
    setNewContent('');
    setNewImageUrl('');
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
    setPostFeedback(
      userCanPublish
        ? 'Artikel berhasil disimpan dan diterbitkan ke halaman Berita & Beranda.'
        : 'Karena peran Anda adalah Author, artikel disimpan sebagai Draf menunggu tinjauan Editor.'
    );
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('pengurus', 'create')) { setMemFeedback('Anda tidak memiliki izin menambah pengurus.'); return; }
    if (!memName.trim() || !memRole.trim()) return;
    const targetUnit =
      orgUnits.find((u) => u.id === memUnitId) || orgUnits[0];
    const matchedDiv = divisions.find((d) => d.name === memDivision);
    const team = management?.document.masterData.regionalTeams.find(t => t.id === memTeam && t.active);
    if (memAssignment === 'division' && (!matchedDiv || targetUnit.scope !== 'komisariat')) {
      setMemFeedback('Pilih divisi aktif pada komisariat.');
      return;
    }
    if (memAssignment === 'regional-team' && (!team || targetUnit.scope !== 'wilayah')) {
      setMemFeedback('Pilih tim aktif pada tingkat wilayah.');
      return;
    }

    onAddMember({
      unitId: targetUnit.id,
      scope: targetUnit.scope,
      unitName: targetUnit.name,
      campus: targetUnit.campus,
      name: memName.trim(),
      role: memRole.trim(),
      assignment: memAssignment,
      divisionId: memAssignment === 'division' ? matchedDiv?.id : undefined,
      divisionName: memAssignment === 'core' ? 'Pengurus Inti' : memAssignment === 'division' ? memDivision : undefined,
      teamId: memAssignment === 'regional-team' ? team?.id : undefined,
      teamName: memAssignment === 'regional-team' ? team?.name : undefined,
      major: memMajor.trim() || 'Ilmu Ekonomi',
      period: targetUnit.period,
      bio:
        memBio.trim() ||
        `Pengurus aktif ${targetUnit.name} periode ${targetUnit.period}.`,
      photoConsent: memConsent,
      portraitKey: memPortraitKey,
      photoUrl: memPhotoUrl.trim() || undefined,
    });
    setMemName('');
    setMemRole('');
    setMemMajor('');
    setMemBio('');
    setMemPhotoUrl('');
    setMemFeedback(
      `Pengurus baru berhasil ditambahkan pada tab ${targetUnit.name}.`
    );
  };

  const handleAddProgramSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!can('divisi-program', 'create')) { setProgFeedback('Anda tidak memiliki izin menambah program.'); return; }
    if (!progTitle.trim() || !progSummary.trim()) return;
    const matchedDiv = divisions.find(d => d.name === progDivision && d.active);
    if (!matchedDiv) { setProgFeedback('Pilih divisi aktif. Jika belum ada, tambahkan melalui Master data.'); return; }

    onAddProgram({
      title: progTitle.trim(),
      divisionId: matchedDiv.id,
      divisionName: matchedDiv.name,
      additionalThemes: progThemes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      summary: progSummary.trim(),
      objective:
        progObjective.trim() ||
        `Mendukung pelaksanaan fokus kerja Divisi ${matchedDiv.name}.`,
      impactMetric: progMetric.trim() || 'Terlaksana pada periode berjalan',
      impactPeriod: 'Periode 2026–2027',
      verifiedImpact: Boolean(progMetric.trim()),
      executingUnit: `Divisi ${matchedDiv.name} Wilayah & Komisariat`,
      status: 'Active',
      featured: true,
    });

    setProgTitle('');
    setProgThemes('');
    setProgSummary('');
    setProgObjective('');
    setProgMetric('');
    setProgFeedback(
      `Program kerja baru berhasil ditambahkan pada Divisi ${matchedDiv.name}.`
    );
  };

  const publishedCount = posts.filter((p) => p.status === 'Published').length;
  const draftCount = posts.filter((p) => p.status !== 'Published').length;
  const filteredSubscribers = filterNewsletterSubscribers(subscribers, {
    searchQuery: subscriberSearch,
    status: subscriberStatusFilter,
  });
  const SUBSCRIBER_PAGE_SIZE = 10;
  const subscriberTotalPages = Math.max(
    1,
    Math.ceil(filteredSubscribers.length / SUBSCRIBER_PAGE_SIZE)
  );
  const currentSubscriberPage = Math.min(subscriberPage, subscriberTotalPages);
  const pagedSubscribers = filteredSubscribers.slice(
    (currentSubscriberPage - 1) * SUBSCRIBER_PAGE_SIZE,
    currentSubscriberPage * SUBSCRIBER_PAGE_SIZE
  );

  useEffect(() => {
    setSubscriberPage(1);
  }, [subscriberSearch, subscriberStatusFilter]);
  const newSubscribersCount = subscribers.filter((s) => s.status === 'Baru').length;
  const verifiedSubscribersCount = subscribers.filter(
    (s) => s.status === 'Terverifikasi'
  ).length;

  const handleExportSubscribers = () => {
    if (filteredSubscribers.length === 0) return;
    const csvContent = buildNewsletterCsvContent(filteredSubscribers);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pelanggan-buletin-genbi-maluku-${referenceDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onExportSubscribersCsv(filteredSubscribers.length);
    setSubscriberFeedback(
      `Berhasil mengekspor ${filteredSubscribers.length} data pelanggan buletin ke berkas CSV.`
    );
  };

  const memberPeriods = [...new Set(members.map((m) => m.period))].sort().reverse();
  const memberSearchQuery = memberSearch.trim().toLowerCase();
  const filteredMembers = memberSearchQuery
    ? members.filter((m) =>
        [m.name, m.role, m.unitName, m.divisionName]
          .join(' ')
          .toLowerCase()
          .includes(memberSearchQuery)
      )
    : members;
  const visibleMemberPeriods = memberPeriods.filter((period) =>
    filteredMembers.some((m) => m.period === period)
  );

  const adminTabs = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['master', 'Master data', Database],
    ['users', 'Manajemen user', Users],
    ['agenda', 'Agenda', Award],
    ['berita', 'Berita dan kegiatan', FileText],
    ['divisi-program', 'Divisi dan program', Briefcase],
    ['pengurus', 'Pengurus dan komisariat', Users],
    ['beasiswa', 'Bantuan pendidikan', Award],
    ['media', 'Galeri dan media', ImageIcon],
    ['pelanggan', 'Pelanggan buletin', Mail],
    ['audit', 'Audit log', History],
  ] as const;
  const visibleTabs = adminTabs.filter(([tab]) => (tab === 'pengurus' ? can('pengurus') || can('kepengurusan') : can(tab)) && (tab !== 'users' || currentRole === 'Super Admin'));
  const selectedTab = visibleTabs.some(([tab]) => tab === activeTab) ? activeTab : visibleTabs[0]?.[0];
  const mobilePrimaryTabs = visibleTabs.filter(([tab]) => ['dashboard', 'master', 'pengurus', 'berita'].includes(tab));

  return (
    <div className={`min-h-screen bg-surface lg:pl-72 ${management ? 'pb-48 sm:pb-44 lg:pb-24' : 'pb-24 lg:pb-0'}`}>
      {/* Sidebar desktop (redesign v2): brand + slogan, navigasi modul vertikal,
          dan pintasan publik. Pada mobile, header atas di bawah ini yang dipakai. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col overflow-hidden bg-navy-900 p-5 text-white isolate lg:flex">
        <VantaBackdrop />
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1" aria-hidden="true">
            <img src="/logo-genbi.webp" alt="" width={40} height={40} className="h-full w-full object-contain" />
          </span>
          <div className="min-w-0">
            <p className="font-bold leading-tight">GenBI Maluku</p>
          </div>
        </div>

        <nav aria-label="Modul panel pengurus" onScroll={handleAdminNavScroll} className={`admin-scrollbar ${adminNavScrolling ? 'admin-scrollbar-scrolling' : ''} mt-8 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1`}>
          {visibleTabs.map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              aria-label={label}
              aria-pressed={selectedTab === tab}
              onClick={() => selectAdminTab(tab)}
              className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors motion-reduce:transition-none ${
                selectedTab === tab
                  ? 'bg-gold-500 font-semibold text-navy-900'
                  : 'text-white/85 hover:bg-white/10 active:bg-white/20'
              }`}
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-4 shrink-0 space-y-2 border-t border-white/15 pt-4">
          <AppLink
            to="/"
            onNavigate={onNavigate}
            className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white"
          >
            Beranda Publik
          </AppLink>
          {management && (
            <div role="group" aria-label="Akun admin" className="flex min-h-11 items-center justify-between gap-3 px-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-white">{management.user.name}</p>
                <p className="truncate text-xs leading-tight text-white/70">{management.user.username} · {management.user.role}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                disabled={management.busy}
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
                Keluar
              </button>
            </div>
          )}
          {!management && <button
            type="button"
            aria-expanded={syncOpen}
            aria-controls="admin-sync-panel"
            onClick={() => setSyncOpen(!syncOpen)}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-white/85 hover:bg-white/10 active:bg-white/20"
          >
            <RefreshCw aria-hidden="true" className={`h-5 w-5 transition-transform duration-300 motion-reduce:transition-none ${syncOpen ? 'rotate-180' : ''}`} />
            Sinkronisasi
          </button>}
        </div>
      </aside>

      <div className="admin-content min-w-0">
      {/* Admin-only top bar — the panel runs as its own shell, separate from
          the public site chrome (no public navbar/footer on /admin). */}
      <header className="sticky top-0 z-40 overflow-hidden bg-navy-900 text-white shadow-md isolate lg:hidden">
        <VantaBackdrop />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 shrink-0" aria-hidden="true">
              <img src="/logo-genbi.webp" alt="" width={40} height={40} className="h-full w-full object-contain" />
            </span>
            <div className="hidden min-w-0 min-[420px]:block">
              <p className="font-bold leading-tight truncate">GenBI Maluku</p>
            </div>
          </div>
          <nav aria-label="Navigasi panel admin" className="flex items-center gap-1.5 sm:gap-2">
            <AppLink
              to="/"
              onNavigate={onNavigate}
              className="inline-flex items-center min-h-11 px-3 rounded-lg text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white"
            >
              Beranda Publik
            </AppLink>
            <AppLink
              to="/berita"
              onNavigate={onNavigate}
              className="hidden sm:inline-flex items-center min-h-11 px-3 rounded-lg text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white"
            >
              Berita Publik
            </AppLink>
            <span className="hidden md:inline-flex items-center px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold whitespace-nowrap">
              {currentRole}
            </span>
            {!management && <button
              type="button"
              aria-label="Sinkronisasi dan pengaturan"
              aria-expanded={syncOpen}
              aria-controls="admin-sync-panel"
              title="Sinkronisasi dan pengaturan"
              onClick={() => setSyncOpen(!syncOpen)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20"
            >
              <RefreshCw aria-hidden="true" className={`h-5 w-5 transition-transform duration-300 motion-reduce:transition-none ${syncOpen ? 'rotate-180' : ''}`} />
            </button>}
            {management && (
              <button
                type="button"
                onClick={onLogout}
                disabled={management.busy}
                aria-label="Keluar"
                title="Keluar"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <LogOut aria-hidden="true" className="h-5 w-5" />
              </button>
            )}
          </nav>
        </div>
      </header>

      <SectionBand
        variant="surface"
        animateOnMount
        className="py-6 lg:py-8"
        innerClassName="space-y-5"
      >
      <h1 className="sr-only">Panel pengurus GenBI Maluku</h1>
       {syncOpen && !management && (
      <div id="admin-sync-panel" onKeyDown={(e) => { if (e.key === 'Escape') setSyncOpen(false); }}>
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 w-full sm:w-auto">
            <label
              htmlFor="cms-role-select"
              className="block text-xs uppercase tracking-wider text-ink font-semibold mb-1"
            >
              Simulasi peran:
            </label>
            <select
              id="cms-role-select"
              value={currentRole}
              onChange={(e) => onChangeRole(e.target.value as AdminRole)}
              className="w-full min-h-11 px-3 py-1.5 rounded-lg border border-line bg-white text-ink text-xs font-bold"
            >
              <option value="Super Admin">Super Admin (Akses Penuh)</option>
              <option value="Admin Konten">Admin Konten (Bisa Terbitkan)</option>
              <option value="Editor">Editor (Bisa Terbitkan)</option>
              <option value="Author">Author (Hanya Draf)</option>
            </select>
          </div>

          <div className="min-w-0 w-full sm:w-auto">
            <label
              htmlFor="cms-date-select"
              className="block text-xs uppercase tracking-wider text-ink font-semibold mb-1"
            >
              Tanggal acuan:
            </label>
            <input
              id="cms-date-select"
              type="date"
              value={referenceDate}
              onChange={(e) => onChangeReferenceDate(e.target.value)}
              className="w-full min-h-11 px-3 py-1.5 rounded-lg border border-line bg-white text-ink text-xs font-mono font-bold"
            />
          </div>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">
              Sinkronisasi server
            </h2>
          </div>
          {serverConfigured && !serverLoggedIn && (
            <form onSubmit={handleAdminLogin} className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="admin-server-password">
                Kata sandi admin server
              </label>
              <input
                id="admin-server-password"
                type="password"
                autoComplete="current-password"
                minLength={12}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Kata sandi admin"
                className="w-full sm:w-auto px-3 py-2 min-h-11 rounded-lg border border-line bg-white text-sm text-ink"
              />
              <Button type="submit" disabled={syncBusy || !adminPassword}>
                {syncBusy ? <><Spinner /> Memproses...</> : 'Masuk'}
              </Button>
            </form>
          )}
          {serverConfigured && serverLoggedIn && (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" onClick={handleSyncToServer} disabled={syncBusy}>
                {syncBusy ? <><Spinner /> Menyinkronkan...</> : 'Sinkronkan'}
              </Button>
              <Button type="button" variant="ghost" onClick={handleAdminLogout} disabled={syncBusy}>
                Keluar
              </Button>
            </div>
          )}
        </div>
        {syncMessage && (
          <StatusNotice tone={syncMessage.type === 'success' ? 'success' : 'error'}>
            {syncMessage.text}
          </StatusNotice>
        )}
        {onResetData && (
          <button type="button" onClick={() => setPendingReset(true)} className="min-h-11 text-xs font-bold text-brand-700 hover:underline">
            Pulihkan data awal
          </button>
        )}
      </Card>
      </div>
      )}

       <h2 className="text-xl font-bold text-ink">{visibleTabs.find(([tab]) => tab === selectedTab)?.[1] ?? 'Tidak ada akses halaman'}</h2>

      {/* Summary KPI Cards — clickable shortcuts to the matching module
          (Dashboard Jabar reference: stat cards double as navigation). */}
       {!management && <FadeInUp><div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('berita')}
          className="text-left cursor-pointer w-full rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-2"
          aria-label={`Lihat ${publishedCount} artikel terbit di tab Berita`}
        >
          <Card className="p-4 h-full">
            <div className="text-xs text-ink-muted">Berita Terbit (Published)</div>
            <div className="text-lg sm:text-2xl font-bold font-mono text-success mt-1 tabular-nums">
              {publishedCount} Artikel
            </div>
          </Card>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('berita')}
          className="text-left cursor-pointer w-full rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-2"
          aria-label={`Lihat ${draftCount} draf di tab Berita`}
        >
          <Card className="p-4 h-full">
            <div className="text-xs text-ink-muted">Draf / Menunggu Tinjauan</div>
            <div className="text-lg sm:text-2xl font-bold font-mono text-gold-800 mt-1 tabular-nums">
              {draftCount} Artikel
            </div>
          </Card>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pengurus')}
          className="text-left cursor-pointer w-full rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-2"
          aria-label={`Lihat ${members.length} pengurus di tab Pengurus`}
        >
          <Card className="p-4 h-full">
            <div className="text-xs text-ink-muted">Pengurus Wilayah & Komisariat</div>
            <div className="text-lg sm:text-2xl font-bold font-mono text-ink mt-1 tabular-nums">
              {members.length} Pengurus
            </div>
          </Card>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('divisi-program')}
          className="text-left cursor-pointer w-full rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:outline-offset-2"
          aria-label={`Lihat program aktif di tab Divisi dan Program`}
        >
          <Card className="p-4 h-full">
            <div className="text-xs text-ink-muted">Program Kerja Aktif</div>
            <div className="text-lg sm:text-2xl font-bold font-mono text-ink mt-1 tabular-nums">
              {programs.filter((p) => p.status === 'Active').length} Program
            </div>
          </Card>
        </button>
      </div></FadeInUp>}

      </SectionBand>

      <SectionBand variant="paper" className="py-6 sm:py-8 lg:py-10 pb-20">
        <FadeInUp key={activeTab} animateOnMount yOffset={16}>
      {management && selectedTab === 'dashboard' && (
        <div className="space-y-6">
          <p className="text-ink-muted">Ringkasan data tersimpan dan perubahan lokal. Periode aktif: <strong className="text-navy-900">{management.document.leadership.activePeriod || 'Belum ditentukan'}</strong>.</p>
          <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {([
              ['berita', 'Berita terbit', publishedCount],
              ['pengurus', 'Pengurus aktif', members.length],
              ['agenda', 'Agenda', (events ?? []).length],
              ['media', 'Album galeri', galleryAlbums.length],
            ] as const).filter(([page]) => can(page)).map(([page, label, count]) => (
              <Card key={page} className="p-5">
                <dt className="text-sm text-ink-muted">{label}</dt>
                <dd className="mt-2 text-3xl font-bold text-navy-900">{count}</dd>
                <button className="mt-3 min-h-11 text-sm font-semibold text-navy-900 hover:underline" type="button" onClick={() => setActiveTab(page)}>Kelola {label.toLowerCase()}</button>
              </Card>
            ))}
          </dl>
          <p className="text-sm text-ink-muted">Angka berasal dari dokumen CMS saat ini, bukan verifikasi keanggotaan atau dampak kegiatan.</p>
        </div>
      )}
      {management && selectedTab === 'master' && <AdminMasterData document={management.document} onChange={management.onChange} canCreate={can('master', 'create')} canEdit={can('master', 'edit')} canDelete={can('master', 'delete')} />}
      {management && selectedTab === 'users' && <AdminUsersPage />}
      {management && selectedTab === 'agenda' && <AdminAgenda document={management.document} onChange={management.onChange} canCreate={can('agenda', 'create')} canEdit={can('agenda', 'edit')} canDelete={can('agenda', 'delete')} />}
      {/* TAB 1: MODUL BERITA */}
      {selectedTab === 'berita' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
          {/* Left 7 Cols: Editorial List */}
          <div className="min-w-0 xl:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">
                Daftar Artikel & Status Penerbitan
              </h2>
              <AppLink
                to="/berita"
                onNavigate={onNavigate}
                className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Pratinjau Halaman Berita
              </AppLink>
            </div>

            {!userCanPublish && (
              <div className="p-3.5 rounded-xl bg-gold-100 border border-warning text-xs text-gold-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Peran aktif Anda adalah <strong>Author</strong>. Anda dapat menulis draf baru, namun pengubahan status ke <span className="font-mono">Published</span> memerlukan izin Editor / Admin.
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Cari artikel</span>
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
                <input
                  type="search"
                  value={postSearch}
                  onChange={(e) => setPostSearch(e.target.value)}
                  placeholder="Cari judul, penulis, atau kategori…"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink"
                />
              </label>
              <label>
                <span className="sr-only">Filter status artikel</span>
                <select
                  value={postStatusFilter}
                  onChange={(e) =>
                    setPostStatusFilter(e.target.value as 'Semua' | EditorialStatus)
                  }
                  className="w-full sm:w-auto px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold text-ink"
                >
                  <option value="Semua">Semua status</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="In Review">In Review</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Archived">Archived</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-ink-muted" role="status">
              Menampilkan {filteredPosts.length} dari {posts.length} artikel
              {postStatusFilter !== 'Semua' ? ` · status ${postStatusFilter}` : ''}
              {postSearch.trim() ? ` · kata kunci "${postSearch.trim()}"` : ''}
            </p>

            {userCanPublish && filteredPosts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-surface border border-line">
                <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer min-h-11">
                  <input
                    type="checkbox"
                    checked={
                      filteredPosts.length > 0 &&
                      filteredPosts.every((p) => selectedPostIds.includes(p.id))
                    }
                    onChange={handleSelectAllFiltered}
                    className="w-5 h-5 accent-[#C00000] cursor-pointer"
                  />
                  Pilih semua hasil filter
                </label>
                <span className="text-xs text-ink-muted" role="status">
                  {selectedPostIds.length} terpilih
                </span>
                <span className="flex-1" />
                <label>
                  <span className="sr-only">Status massal</span>
                  <select
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value as EditorialStatus)}
                    className="px-3 py-2 min-h-11 rounded-lg border border-line bg-white text-xs font-semibold text-ink"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Review">In Review</option>
                    <option value="Published">Published</option>
                    <option value="Archived">Archived</option>
                  </select>
                </label>
                <Button
                  type="button"
                  onClick={handleBulkApplyStatus}
                  disabled={selectedPostIds.length === 0}
                >
                  Terapkan ke terpilih
                </Button>
                {selectedPostIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSelectedPostIds([])}
                  >
                    Batalkan pilihan
                  </Button>
                )}
              </div>
            )}

            <div className="space-y-3">
              {filteredPosts.length === 0 && (
                <Card className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-ink">Tidak ada artikel yang cocok</p>
                  <p className="text-xs text-ink-muted">Coba ubah kata kunci atau filter status.</p>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setPostSearch('');
                      setPostStatusFilter('Semua');
                    }}
                  >
                    Reset pencarian & filter
                  </Button>
                </Card>
              )}
              {filteredPosts.map((post) => (
                <Card
                  key={post.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                    {userCanPublish && (
                      <label className="flex items-center min-h-11 shrink-0 cursor-pointer">
                        <span className="sr-only">Pilih {post.title}</span>
                        <input
                          type="checkbox"
                          checked={selectedPostIds.includes(post.id)}
                          onChange={() => togglePostSelection(post.id)}
                          className="w-5 h-5 accent-[#C00000] cursor-pointer"
                        />
                      </label>
                    )}
                    <LazyImage
                      src={getPostImageUrl(post)}
                      blurDataUrl={getThemeBlurDataUrl(post.imageTheme)}
                      alt={post.title}
                      loading="lazy"
                      decoding="async"
                      containerClassName="w-20 h-16 rounded-lg shrink-0 border border-line bg-navy-900"
                      className="w-full h-full object-cover"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <BadgeKategori category={post.category} />
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-mono font-semibold ${
                            post.status === 'Published'
                              ? 'bg-success-100 text-success'
                              : post.status === 'Draft'
                              ? 'bg-gold-100 text-gold-800'
                              : 'bg-surface text-ink-muted'
                          }`}
                        >
                          Status: {post.status}
                        </span>
                        <span className="text-xs text-ink-muted font-mono">
                          {post.publishedAt}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-ink">{post.title}</h3>
                      <div className="text-xs text-ink-muted">
                        Penulis: {post.author} · Unit: {post.unitLabel} · URL:{' '}
                        <span className="font-mono break-all">/berita/{post.slug}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor={`status-${post.id}`} className="sr-only">
                      Ubah status {post.title}
                    </label>
                    <select
                      id={`status-${post.id}`}
                      value={post.status}
                      disabled={!userCanPublish}
                      onChange={(e) =>
                        onUpdatePostStatus(post.id, e.target.value as EditorialStatus)
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-line bg-paper text-ink disabled:opacity-50"
                    >
                      <option value="Draft">Draft</option>
                      <option value="In Review">In Review</option>
                      <option value="Published">Published</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Sticky Create New Article Form (P2-8) */}
          <Card className="min-w-0 xl:col-span-5 p-4 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-brand-700 flex items-center gap-2">
              <Plus className="w-5 h-5" /> Buat Berita / Pengumuman Baru
            </h2>

            {postFeedback && (
              <StatusNotice tone={/tidak memiliki izin|^pilih /i.test(postFeedback) ? 'error' : 'success'}>
                {postFeedback}
              </StatusNotice>
            )}

            <form onSubmit={handleAddPostSubmit} className="space-y-4">
              <Field id="new-post-title" label="Judul Berita">
                <input
                  id="new-post-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Sosialisasi CBP Rupiah di Desa Latuhalat"
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm text-ink"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field id="new-post-cat" label="Kategori berita">
                  <select
                    id="new-post-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryBadge)}
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs text-ink"
                  >
                    {!newsCategories.length && <option value="">Tambahkan kategori di Master data</option>}
                    {newsCategories.map(category => <option key={category} value={category}>{category}</option>)}
                  </select>
                </Field>

                <Field id="new-post-unit" label="Unit Organisasi">
                  <select
                    id="new-post-unit"
                    value={newUnitId}
                    onChange={(e) => setNewUnitId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs text-ink"
                  >
                    {orgUnits.filter(u => u.active).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field id="new-post-author" label="Nama Penulis">
                <input
                  id="new-post-author"
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm text-ink"
                />
              </Field>

              <Field id="new-post-summary" label="Ringkasan Singkat">
                <textarea
                  id="new-post-summary"
                  rows={2}
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Ringkasan 1-2 kalimat..."
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm text-ink"
                />
              </Field>

              <Field id="new-post-content" label="Isi Artikel Lengkap">
                <textarea
                  id="new-post-content"
                  rows={3}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Paragraf utama berita..."
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm text-ink"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field id="new-post-theme" label="Foto Dokumentasi Bawaan">
                  <select
                    id="new-post-theme"
                    value={newImageTheme}
                    onChange={(e) => setNewImageTheme(e.target.value as VisualTheme)}
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs text-ink"
                  >
                    <option value="coastal">Edukasi Sekolah Pesisir</option>
                    <option value="qris">Pendampingan QRIS UMKM</option>
                    <option value="mangrove">Konservasi Mangrove Teluk</option>
                    <option value="scholarship">Sosialisasi Beasiswa Kampus</option>
                    <option value="cultural">Pentas Seni & Budaya</option>
                    <option value="leadership">Rapat & Diskusi BI Corner</option>
                  </select>
                </Field>
                <Field id="new-post-image-url" label="Gambar Khusus (Opsional)">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => beritaImageRef.current?.click()}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-navy-900 px-3 text-xs font-semibold text-navy-900 hover:bg-navy-100"
                    >
                      Unggah Gambar
                    </button>
                    <span className="text-xs text-ink-muted">
                      {newImageUrl ? 'Gambar terpilih' : 'Belum ada gambar terpilih'}
                    </span>
                    {newImageUrl && (
                      <button
                        type="button"
                        onClick={() => setNewImageUrl('')}
                        className="min-h-11 cursor-pointer px-2 text-xs font-semibold text-danger hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                    <input
                      ref={beritaImageRef}
                      id="new-post-image-url"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label="Unggah gambar khusus berita"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          setBeritaImageError('');
                          setNewImageUrl(await downscalePhoto(file));
                        } catch {
                          setBeritaImageError('Gagal membaca berkas gambar.');
                        }
                      }}
                    />
                  </div>
                  {beritaImageError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-danger">
                      {beritaImageError}
                    </p>
                  )}
                </Field>
              </div>

              <Button type="submit" variant="primary" className="w-full">
                {userCanPublish
                  ? 'Simpan & Terbitkan Berita'
                  : 'Simpan sebagai Draf (Author)'}
              </Button>

              {(newTitle.trim() || newSummary.trim()) && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Pratinjau Artikel
                  </p>
                  <Card className="overflow-hidden">
                    <LazyImage
                      src={getPostImageUrl({
                        imageTheme: newImageTheme,
                        imageUrl: newImageUrl.trim() || undefined,
                      })}
                      blurDataUrl={getThemeBlurDataUrl(newImageTheme)}
                      alt={newTitle || 'Pratinjau gambar artikel'}
                      loading="lazy"
                      decoding="async"
                      containerClassName="w-full h-36 bg-navy-900"
                      className="w-full h-full object-cover"
                    />
                    <div className="p-4 space-y-1.5">
                      <BadgeKategori category={newCategory} />
                      <h3 className="text-sm font-bold text-ink">
                        {newTitle.trim() || 'Judul artikel…'}
                      </h3>
                      <p className="text-xs text-ink-muted line-clamp-2">
                        {newSummary.trim() || 'Ringkasan singkat artikel akan tampil di sini…'}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {newAuthor.trim() || 'Tim Redaksi GenBI'}
                      </p>
                    </div>
                  </Card>
                </div>
              )}
            </form>
          </Card>
        </div>
      )}

      {/* TAB 2: 5 DIVISI MASTER & PROGRAM KERJA (PRD v1.2 Section 7 & 8.4) */}
      {selectedTab === 'divisi-program' && (
        <div className="space-y-8">
          {/* 5 Master Divisions Table */}
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Lima Divisi Kanonis (Data Master)
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-surface text-brand-700">
                {userIsSuperAdmin
                  ? 'Akses Super Admin: Terkunci Sesuai Kanon PRD'
                  : 'Mode Baca (Non-Super Admin)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-5 gap-3 md:gap-4">
              {divisions.map((div, idx) => (
                <div
                  key={div.id}
                  className={`p-4 rounded-xl bg-surface border border-line space-y-2 ${
                    idx === divisions.length - 1 && divisions.length % 2 === 1
                      ? 'sm:col-span-2 2xl:col-span-1'
                      : ''
                  }`}
                >
                  <BadgeKategori category={div.name} />
                  <div className="text-sm font-bold text-ink">Divisi {div.name}</div>
                  <p className="text-xs text-ink-muted line-clamp-3">{div.summary}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Program Kerja List + Add Program Form (P1-5 Fixed: Programs are editable!) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
            <div className="min-w-0 xl:col-span-7 space-y-3">
              <h3 className="text-lg font-bold text-ink">
                Daftar Program Kerja Aktif ({programs.length})
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {programs.map((prog) => (
                  <Card key={prog.id} className="p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <BadgeKategori category={prog.divisionName} />
                      <span className="text-xs font-mono text-success font-semibold">
                        {prog.status}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-brand-700">{prog.title}</h4>
                    <p className="text-sm text-ink-muted">{prog.summary}</p>
                    <div className="text-xs text-teal-700 font-semibold">
                      Indikator: {prog.impactMetric} ({prog.executingUnit})
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <Card className="min-w-0 xl:col-span-5 p-4 sm:p-6 space-y-4">
              <h3 className="text-base font-bold text-brand-700">
                Tambah Program Kerja ke Divisi Master
              </h3>
              {progFeedback && (
                <StatusNotice tone={/tidak memiliki izin|^pilih /i.test(progFeedback) ? 'error' : 'success'}>
                  {progFeedback}
                </StatusNotice>
              )}
              <form onSubmit={handleAddProgramSubmit} className="space-y-3">
                <Field id="prog-title" label="Nama Program Kerja">
                  <input
                    id="prog-title"
                    type="text"
                    required
                    value={progTitle}
                    onChange={(e) => setProgTitle(e.target.value)}
                    placeholder="Contoh: Kelas Literasi Keuangan Pesisir"
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  />
                </Field>
                <Field id="prog-div" label="Divisi Utama (Wajib dari 5 Data Master)">
                  <select
                    id="prog-div"
                    value={progDivision}
                    onChange={(e) =>
                      setProgDivision(e.target.value as CanonicalDivisionName)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.name}>
                        Divisi {d.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  id="prog-themes"
                  label="Tema Tambahan (Pisahkan dengan koma)"
                >
                  <input
                    id="prog-themes"
                    type="text"
                    value={progThemes}
                    onChange={(e) => setProgThemes(e.target.value)}
                    placeholder="Contoh: Literasi Kebanksentralan, UMKM"
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  />
                </Field>
                <Field id="prog-summary" label="Ringkasan Program">
                  <textarea
                    id="prog-summary"
                    rows={2}
                    required
                    value={progSummary}
                    onChange={(e) => setProgSummary(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  />
                </Field>
                <Field id="prog-metric" label="Indikator Pelaksanaan Terverifikasi">
                  <input
                    id="prog-metric"
                    type="text"
                    value={progMetric}
                    onChange={(e) => setProgMetric(e.target.value)}
                    placeholder="Contoh: Terlaksana di 3 komisariat kampus"
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  />
                </Field>
                {!divisions.some(d => d.active) && <p role="status" className="text-sm text-ink-muted">Belum ada divisi aktif. Tambahkan divisi di Master data sebelum membuat program.</p>}
                <Button type="submit" variant="primary" disabled={!divisions.some(d => d.active) || !can('divisi-program', 'create')} className="w-full">
                  Simpan Program Kerja
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 3: PENGURUS WILAYAH & 3 KOMISARIAT KAMPUS (PRD v1.2 Section 7 & 8.4) */}
      {selectedTab === 'pengurus' && (
        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-ink-muted">Susunan aktif dan pergantian periode berada dalam satu halaman.</p>
            {management && can('kepengurusan') && (can('kepengurusan', 'create') || can('kepengurusan', 'edit')) && (
              <Button type="button" onClick={() => document.getElementById('leadership-period')?.focus()}>
                Periode Kepengurusan Baru
              </Button>
            )}
          </div>
          {management && can('kepengurusan') && <AdminLeadership document={management.document} onChange={management.onChange} onActivate={management.onActivate} canCreate={can('kepengurusan', 'create')} canEdit={can('kepengurusan', 'edit')} canDelete={can('kepengurusan', 'delete')} busy={management.busy} />}
          {can('pengurus') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
          <div className="min-w-0 xl:col-span-7 space-y-4">
            <h2 className="text-lg font-bold text-ink">
              Daftar Pengurus per Unit (Wilayah & Tiga Komisariat)
            </h2>
            <div>
              <label htmlFor="member-search" className="sr-only">
                Cari anggota pengurus
              </label>
              <input
                id="member-search"
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Cari nama, jabatan, atau unit…"
                className="w-full min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
            {visibleMemberPeriods.map((period) => (
              <section key={period} aria-label={`Anggota periode ${period}`}>
                <h3 className="mb-2 text-sm font-bold text-brand-700">
                  Periode {period} ({filteredMembers.filter((m) => m.period === period).length} anggota)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredMembers.filter((m) => m.period === period).map((m) => (
                <Card key={m.id} className="p-4 space-y-2">
                  <div className="flex items-start gap-3">
                    <OfficerAvatar member={m} size="md" />
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-brand-700 truncate">{m.unitName}</span>
                        <span className="font-mono text-ink-muted shrink-0">{m.period}</span>
                      </div>
                      <div className="text-sm font-bold text-ink truncate">{m.name}</div>
                      <div className="text-xs text-teal-700 font-semibold">{m.role}</div>
                      <div className="text-xs text-ink-muted">
                        {memberGroupLabel(m)} · {m.major}
                      </div>
                    </div>
                  </div>
                  {onUpdateMemberPhoto && can('pengurus', 'edit') && (
                    <MemberPhotoEditor
                      key={`${m.id}:${m.photoUrl ?? ''}`}
                      member={m}
                      onSave={onUpdateMemberPhoto}
                    />
                  )}
                </Card>
              ))}
                </div>
              </section>
            ))}
            {filteredMembers.length === 0 && (
              <p className="text-sm font-semibold text-ink">
                Tidak ada anggota yang cocok dengan pencarian.
              </p>
            )}
          </div>

          <Card className="min-w-0 xl:col-span-5 p-4 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-brand-700">
              Tambah Pengurus (Wilayah atau Komisariat)
            </h3>
            {memFeedback && (
              <StatusNotice tone={/tidak memiliki izin|^pilih /i.test(memFeedback) ? 'error' : 'success'}>
                {memFeedback}
              </StatusNotice>
            )}
            <form onSubmit={handleAddMemberSubmit} className="space-y-3">
              <Field
                id="mem-unit"
                label="Pilih Unit Organisasi (Asal Struktur Wajib Eksplisit)"
              >
                <select
                  id="mem-unit"
                  value={memUnitId}
                  onChange={(e) => { setMemUnitId(e.target.value); setMemAssignment('core'); }}
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                >
                  {orgUnits.filter(u => u.active).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.scope === 'wilayah'
                        ? 'Tingkat Wilayah: GenBI Maluku'
                        : `Tingkat Komisariat: ${u.campus}`}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="mem-name" label="Nama Lengkap Pengurus">
                <input
                  id="mem-name"
                  type="text"
                  required
                  value={memName}
                  onChange={(e) => setMemName(e.target.value)}
                  placeholder="Contoh: Alfa Tuhumury"
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                />
              </Field>
              <Field id="mem-assignment" label="Kelompok penugasan">
                <select id="mem-assignment" value={memAssignment} onChange={e => setMemAssignment(e.target.value as typeof memAssignment)} className="w-full min-h-11 rounded-lg border border-line px-3">
                  <option value="core">Pengurus Inti</option>
                  {orgUnits.find(u => u.id === memUnitId)?.scope === 'wilayah'
                    ? <option value="regional-team">Tim Tingkat Wilayah</option>
                    : <option value="division">Divisi Komisariat</option>}
                </select>
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {memAssignment === 'division' && <Field id="mem-div" label="Divisi komisariat">
                  <select
                    id="mem-div"
                    value={memDivision}
                    onChange={(e) =>
                      setMemDivision(
                        e.target.value as CanonicalDivisionName | 'Pengurus Inti'
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs"
                  >
                    {divisions.filter(d => d.active).map((d) => (
                      <option key={d.id} value={d.name}>
                        Divisi {d.name}
                      </option>
                    ))}
                  </select>
                </Field>}
                {memAssignment === 'regional-team' && <Field id="mem-team" label="Tim wilayah">
                  <select id="mem-team" required value={memTeam} onChange={e => setMemTeam(e.target.value)} className="w-full min-h-11 rounded-lg border border-line px-3">
                    <option value="">Pilih tim</option>
                    {management?.document.masterData.regionalTeams.filter(t => t.active).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </Field>}
                <Field id="mem-role" label="Jabatan">
                  <input
                    id="mem-role"
                    type="text"
                    required
                    value={memRole}
                    onChange={(e) => setMemRole(e.target.value)}
                    placeholder="Contoh: Koordinator Divisi"
                    className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                  />
                </Field>
              </div>
              <Field id="mem-major" label="Program Studi / Jurusan">
                <input
                  id="mem-major"
                  type="text"
                  value={memMajor}
                  onChange={(e) => setMemMajor(e.target.value)}
                  placeholder="Contoh: Ilmu Ekonomi"
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                />
              </Field>
              <Field id="mem-bio" label="Deskripsi Singkat Tugas">
                <textarea
                  id="mem-bio"
                  rows={2}
                  value={memBio}
                  onChange={(e) => setMemBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-line text-sm"
                />
              </Field>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" checked={memConsent} onChange={e => setMemConsent(e.target.checked)} className="h-5 w-5" />
                Pengurus menyetujui penayangan foto di situs dan arsip publik.
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field id="mem-portrait" label="Potret Bawaan Pengurus">
                  <select
                    id="mem-portrait"
                    value={memPortraitKey}
                    onChange={(e) =>
                      setMemPortraitKey(e.target.value as OfficerPortraitKey)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-line text-xs"
                  >
                    <option value="ketua-pria">Potret Formal Pria (Jas Navy)</option>
                    <option value="sekretaris-wanita">Potret Formal Wanita (Jas Marun)</option>
                    <option value="bendahara-hijab">Potret Formal Hijab (Navy)</option>
                    <option value="koord-wanita">Potret Formal Wanita (Jas Navy)</option>
                    <option value="koord-pria">Potret Batik Pria (Kacamata)</option>
                  </select>
                </Field>
                <Field id="mem-photo-url" label="Foto Profil (Opsional)">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => memPhotoRef.current?.click()}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-navy-900 px-3 text-xs font-semibold text-navy-900 hover:bg-navy-100"
                    >
                      Unggah Foto
                    </button>
                    <span className="text-xs text-ink-muted">
                      {memPhotoUrl ? 'Foto terpilih' : 'Belum ada foto terpilih'}
                    </span>
                    {memPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setMemPhotoUrl('')}
                        className="min-h-11 cursor-pointer px-2 text-xs font-semibold text-danger hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                    <input
                      ref={memPhotoRef}
                      id="mem-photo-url"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label="Unggah foto profil anggota baru"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          setMemPhotoError('');
                          setMemPhotoUrl(await downscalePhoto(file));
                        } catch {
                          setMemPhotoError('Gagal membaca berkas gambar.');
                        }
                      }}
                    />
                  </div>
                  {memPhotoError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-danger">
                      {memPhotoError}
                    </p>
                  )}
                </Field>
              </div>
              <Button type="submit" variant="primary" className="w-full">
                Tambahkan Pengurus ke Unit Terpilih
              </Button>
            </form>
          </Card>
        </div>
          )}
        </div>
      )}

      {/* TAB 4: MODUL BANTUAN PENDIDIKAN & TENGGAT */}
      {selectedTab === 'beasiswa' && (
        <Card className="p-6 space-y-6 max-w-3xl">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-brand-700">
              Pengaturan Informasi & Tenggat Bantuan Pendidikan BI
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="sch-starts" label="Tanggal Mulai Tayang (starts_at)">
              <input
                id="sch-starts"
                type="date"
                value={scholarship.startsAt}
                onChange={(e) =>
                  onUpdateScholarship({ ...scholarship, startsAt: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-line text-sm font-mono"
              />
            </Field>

            <Field id="sch-ends" label="Tanggal Berakhir / Tenggat (ends_at)">
              <input
                id="sch-ends"
                type="date"
                value={scholarship.endsAt}
                onChange={(e) =>
                  onUpdateScholarship({ ...scholarship, endsAt: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-line text-sm font-mono"
              />
            </Field>
          </div>

          <Field id="sch-status" label="Status Pengumuman Beasiswa">
            <select
              id="sch-status"
              value={scholarship.status}
              onChange={(e) =>
                onUpdateScholarship({
                  ...scholarship,
                  status: e.target.value as EditorialStatus,
                })
              }
              className="w-full max-w-full px-3 py-2 min-h-11 rounded-lg border border-line text-sm font-semibold"
            >
              <option value="Published">
                Published (Aktif selama dalam rentang tenggat)
              </option>
              <option value="Archived">Archived (Tutup Pendaftaran)</option>
            </select>
          </Field>

          <div className="pt-2">
            <AppLink
              to="/#bantuan-pendidikan"
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold"
            >
              Lihat Hasil di Section Bantuan Pendidikan (Beranda) →
            </AppLink>
          </div>
        </Card>
      )}

      {/* TAB 5: GALERI & PROTEKSI RELASI MEDIA (PRD 8.6) */}
      {selectedTab === 'media' && (
        <div className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">
              Pengelolaan Album Galeri & Proteksi Relasi Artikel (PRD 8.6)
            </h2>
          </div>

          {mediaMessage && (
            <StatusNotice tone={mediaMessage.type === 'error' ? 'error' : 'success'}>
              {mediaMessage.text}
            </StatusNotice>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {galleryAlbums.map((album) => {
              const check = canDeleteMediaItem(album, posts);
              const photoCount = album.items.filter((i) => i.mediaType === 'Photo').length;
              const videoCount = album.items.filter((i) => i.mediaType === 'Video').length;
              return (
                <Card
                  key={album.id}
                  className="p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <BadgeKategori category={album.category} />
                    <h3 className="text-sm font-bold text-ink pt-1">{album.title}</h3>
                    <p className="text-xs text-ink-muted">
                      {photoCount} Foto · {videoCount} Video · Tanggal: {formatIndonesianDate(album.date)}
                    </p>
                    {album.usedByPostSlug ? (
                      <p className="text-xs font-semibold text-brand-700">
                        Dipakai oleh artikel: /berita/{album.usedByPostSlug}
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        Tidak terikat ke artikel berita
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onDeleteMedia(album.id);
                      if (!res.allowed) {
                        setMediaMessage({
                          type: 'error',
                          text: res.reason || 'Album media masih dipakai artikel.',
                        });
                      } else {
                        setMediaMessage({
                          type: 'success',
                          text: `Album "${album.title}" berhasil dihapus dari galeri.`,
                        });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      check.allowed
                        ? 'bg-surface text-danger hover:bg-danger-100'
                        : 'bg-surface text-ink-muted'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: PELANGGAN BULETIN (NEWSLETTER SUBSCRIBERS) */}
      {selectedTab === 'pelanggan' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-ink">
                Daftar Pelanggan Buletin Resmi
              </h2>
            </div>
            <Button
              type="button"
              variant="primary"
              disabled={filteredSubscribers.length === 0}
              onClick={handleExportSubscribers}
              className="whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" /> Ekspor CSV ({filteredSubscribers.length})
            </Button>
          </div>

          {/* Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="text-xs text-ink-muted">Total Pelanggan Terdaftar</div>
              <div className="text-2xl font-bold font-mono text-ink mt-1 tabular-nums">
                {subscribers.length} Email
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-ink-muted">Perlu Ditinjau (Baru)</div>
              <div className="text-2xl font-bold font-mono text-navy-900 mt-1 tabular-nums">
                {newSubscribersCount} Email
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-ink-muted">Status Terverifikasi</div>
              <div className="text-2xl font-bold font-mono text-success mt-1 tabular-nums">
                {verifiedSubscribersCount} Email
              </div>
            </Card>
          </div>

          {subscriberFeedback && (
            <StatusNotice tone="success">
              <span className="flex flex-wrap items-center justify-between gap-3">
                <span>{subscriberFeedback}</span>
                <button
                  type="button"
                  onClick={() => setSubscriberFeedback('')}
                  className="min-h-11 text-xs font-semibold underline cursor-pointer shrink-0"
                >
                  Tutup
                </button>
              </span>
            </StatusNotice>
          )}

          <Card className="overflow-hidden">
            {/* Search & Status Filter Toolbar */}
            <div className="p-4 bg-surface border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="subscriber-search-input"
                  type="search"
                  value={subscriberSearch}
                  onChange={(e) => setSubscriberSearch(e.target.value)}
                  placeholder="Cari alamat email atau catatan halaman..."
                  aria-label="Cari alamat email pelanggan buletin"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-line text-xs sm:text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['Semua', 'Baru', 'Terverifikasi', 'Berhenti'] as const).map(
                  (statusOption) => {
                    const active = subscriberStatusFilter === statusOption;
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => setSubscriberStatusFilter(statusOption)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-navy-900 text-white'
                            : 'bg-white border border-line text-ink-muted hover:text-ink hover:bg-paper'
                        }`}
                      >
                        {statusOption}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {filteredSubscribers.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-paper text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="py-3 px-4">Alamat Email</th>
                      <th className="py-3 px-4">Sumber & Catatan</th>
                      <th className="py-3 px-4 whitespace-nowrap">Tanggal Daftar</th>
                      <th className="py-3 px-4">Status Tinjau</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-xs sm:text-sm">
                    {pagedSubscribers.map((sub) => (
                      <tr
                        key={sub.id}
                        className="hover:bg-paper/70 transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-ink font-mono text-xs sm:text-sm">
                          {sub.email}
                        </td>
                        <td className="py-3 px-4 text-xs text-ink-muted">
                          <div className="font-medium text-ink">{sub.source}</div>
                          {sub.notes && (
                            <div className="text-ink-muted truncate max-w-[220px]">
                              {sub.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                          {formatIndonesianDate(sub.subscribedAt)}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Ubah status tinjau untuk ${sub.email}`}
                            value={sub.status}
                            onChange={(e) => {
                              const nextStatus = e.target
                                .value as NewsletterSubscriberStatus;
                              onUpdateSubscriberStatus(sub.id, nextStatus);
                              setSubscriberFeedback(
                                `Status ${sub.email} diperbarui menjadi "${nextStatus}".`
                              );
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none cursor-pointer ${
                              sub.status === 'Terverifikasi'
                                ? 'bg-success-100 border-success/30 text-success'
                                : sub.status === 'Baru'
                                ? 'bg-navy-100 border-navy-900/20 text-navy-900'
                                : 'bg-surface border-line text-ink-muted'
                            }`}
                          >
                            <option value="Baru">Baru</option>
                            <option value="Terverifikasi">Terverifikasi</option>
                            <option value="Berhenti">Berhenti</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setPendingDeleteSubscriber(sub)}
                            aria-label={`Hapus ${sub.email}`}
                            className="px-2.5 py-1.5 rounded-lg bg-surface text-danger hover:bg-danger-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {filteredSubscribers.length > 0 && subscriberTotalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={currentSubscriberPage <= 1}
                  onClick={() => setSubscriberPage((p) => Math.max(1, p - 1))}
                >
                  ← Sebelumnya
                </Button>
                <span className="text-xs text-ink-muted font-mono" role="status">
                  Halaman {currentSubscriberPage} dari {subscriberTotalPages} ·{' '}
                  {filteredSubscribers.length} pelanggan
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={currentSubscriberPage >= subscriberTotalPages}
                  onClick={() =>
                    setSubscriberPage((p) => Math.min(subscriberTotalPages, p + 1))
                  }
                >
                  Berikutnya →
                </Button>
              </div>
            )}
            {filteredSubscribers.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-ink">
                  {subscribers.length === 0
                    ? 'Belum ada alamat email pelanggan buletin yang tercatat.'
                    : 'Tidak ada data pelanggan yang sesuai dengan filter atau pencarian Anda.'}
                </p>
                <p className="text-xs text-ink-muted">
                  {subscribers.length === 0
                    ? 'Pengunjung dapat mendaftarkan email melalui formulir langganan buletin di footer situs.'
                    : 'Coba ubah kata kunci pencarian email atau atur ulang filter status tinjau.'}
                </p>
                {(subscriberSearch || subscriberStatusFilter !== 'Semua') && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setSubscriberSearch('');
                      setSubscriberStatusFilter('Semua');
                    }}
                  >
                    Reset Filter
                  </Button>
                )}
              </div>
            ) : null}
          </Card>

          <KonfirmasiModal
            isOpen={Boolean(pendingDeleteSubscriber)}
            title="Hapus Data Pelanggan Buletin"
            description={
              pendingDeleteSubscriber
                ? `Apakah Anda yakin ingin menghapus alamat email "${pendingDeleteSubscriber.email}" dari daftar pelanggan buletin GenBI Maluku?`
                : ''
            }
            confirmLabel="Ya, Hapus"
            cancelLabel="Batal"
            onCancel={() => setPendingDeleteSubscriber(null)}
            onConfirm={() => {
              if (!pendingDeleteSubscriber) return;
              const deletedEmail = pendingDeleteSubscriber.email;
              onDeleteSubscriber(pendingDeleteSubscriber.id);
              setPendingDeleteSubscriber(null);
              setSubscriberFeedback(
                `Alamat email "${deletedEmail}" telah dihapus dari daftar pelanggan.`
              );
            }}
          />
        </div>
      )}

      {/* TAB 7: AUDIT LOG */}
      {selectedTab === 'audit' && (
        <Card className="overflow-hidden">
          <div className="px-6 py-4 bg-surface border-b border-line flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">
              Jejak Aktivitas Editorial & Keamanan (Audit Log)
            </h2>
            <span className="text-xs text-ink-muted font-mono">
              Menampilkan {auditShowAll ? auditLogs.length : Math.min(15, auditLogs.length)} dari {auditLogs.length} entri
            </span>
          </div>
          <div className="divide-y divide-line">
            {(auditShowAll ? auditLogs : auditLogs.slice(0, 15)).map((log) => (
              <div
                key={log.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                  <span className="font-bold text-ink">{log.actor}</span>
                  <span className="px-2 py-0.5 rounded bg-surface text-brand-700 font-semibold">
                    {log.role}
                  </span>
                  <span className="text-ink-muted">{log.action}:</span>
                  <span className="font-semibold text-navy-900">
                    {log.targetTitle}
                  </span>
                </div>
                <div className="font-mono text-ink-muted tabular-nums">
                  {log.timestamp}
                </div>
              </div>
            ))}
          </div>
          {auditLogs.length > 15 && (
            <div className="px-6 py-4 border-t border-line text-center">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setAuditShowAll((prev) => !prev)}
              >
                {auditShowAll
                  ? 'Tampilkan 15 entri terbaru saja'
                  : `Tampilkan semua ${auditLogs.length} entri`}
              </Button>
            </div>
          )}
        </Card>
      )}
      <KonfirmasiModal
        isOpen={pendingReset}
        title="Pulihkan Data Awal CMS"
        description="Seluruh perubahan yang tersimpan di browser ini (artikel, program, pengurus, beasiswa, galeri, pelanggan, log audit) akan dikembalikan ke data bawaan awal. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Pulihkan"
        cancelLabel="Batal"
        onCancel={() => setPendingReset(false)}
        onConfirm={() => {
          onResetData?.();
          setPendingReset(false);
        }}
      />
        </FadeInUp>
      </SectionBand>
      {management && (
        <div role="group" aria-label="Tindakan dokumen" className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:bottom-0 lg:left-72">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">{canSave ? 'Ada perubahan belum disimpan' : 'Tidak ada perubahan lokal'}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={management.busy} onClick={onReloadData}>Muat ulang data</Button>
              <Button disabled={management.busy || !canSave} onClick={onSave}>
                {management.busy ? <><Spinner /> Memproses...</> : 'Simpan perubahan'}
              </Button>
            </div>
          </div>
        </div>
      )}
      <nav aria-label="Navigasi bawah panel admin" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] isolate z-40 overflow-hidden rounded-full border-2 border-white/35 bg-navy-900 text-white shadow-[0_12px_32px_rgba(27,42,74,0.4)] lg:hidden">
        <VantaBackdrop />
        <div className="relative mx-auto flex max-w-7xl items-stretch overflow-hidden rounded-full px-1 py-1">
          {mobilePrimaryTabs.map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              aria-label={label}
              aria-pressed={selectedTab === tab}
              title={label}
              onClick={() => selectAdminTab(tab)}
              className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-semibold leading-tight transition-colors motion-reduce:transition-none ${selectedTab === tab ? 'bg-gold-500 text-navy-900' : 'text-white/85 hover:bg-white/10 active:bg-white/20'}`}
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate">{tab === 'pengurus' ? 'Pengurus' : tab === 'berita' ? 'Berita' : tab === 'master' ? 'Master' : label}</span>
            </button>
          ))}
          <button
            type="button"
            aria-label="Menu navigasi"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-admin-sidebar"
            title="Menu navigasi"
            onClick={() => setMobileNavOpen(true)}
            className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-semibold leading-tight text-white/85 transition-colors hover:bg-white/10 active:bg-white/20 motion-reduce:transition-none"
          >
            <Menu aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate">Menu</span>
          </button>
        </div>
      </nav>
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigasi panel admin">
          <button type="button" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="absolute inset-0 h-full w-full cursor-pointer bg-navy-900/60" />
          <aside id="mobile-admin-sidebar" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy-900 p-5 text-white shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1" aria-hidden="true">
                  <img src="/logo-genbi.webp" alt="" width={40} height={40} className="h-full w-full object-contain" />
                </span>
                <p className="truncate font-bold leading-tight">GenBI Maluku</p>
              </div>
              <button type="button" autoFocus aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 hover:text-white">
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Modul panel pengurus" onScroll={handleAdminNavScroll} className={`admin-scrollbar ${adminNavScrolling ? 'admin-scrollbar-scrolling' : ''} mt-6 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1`}>
              {visibleTabs.map(([tab, label, Icon]) => (
                <button
                  key={tab}
                  type="button"
                  aria-label={label}
                  aria-pressed={selectedTab === tab}
                  onClick={() => selectAdminTab(tab)}
                  className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors motion-reduce:transition-none ${selectedTab === tab ? 'bg-gold-500 font-semibold text-navy-900' : 'text-white/85 hover:bg-white/10 active:bg-white/20'}`}
                >
                  <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
            <div className="mt-4 shrink-0 space-y-2 border-t border-white/15 pt-4">
              <AppLink to="/" onNavigate={path => { setMobileNavOpen(false); onNavigate(path); }} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white">
                Beranda Publik
              </AppLink>
              {management && (
                <div role="group" aria-label="Akun admin" className="flex min-h-11 items-center justify-between gap-3 px-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight text-white">{management.user.name}</p>
                    <p className="truncate text-xs leading-tight text-white/70">{management.user.username} · {management.user.role}</p>
                  </div>
                  <button type="button" onClick={() => { setMobileNavOpen(false); onLogout?.(); }} disabled={management.busy} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50">
                    <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
                    Keluar
                  </button>
                </div>
              )}
              {!management && <button type="button" aria-expanded={syncOpen} aria-controls="admin-sync-panel" onClick={() => { setSyncOpen(!syncOpen); setMobileNavOpen(false); }} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-white/85 hover:bg-white/10 active:bg-white/20">
                <RefreshCw aria-hidden="true" className="h-5 w-5 shrink-0" />
                Sinkronisasi
              </button>}
            </div>
          </aside>
        </div>
      )}
      </div>
    </div>
  );
};
