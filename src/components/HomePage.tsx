import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  PostItem,
  ProgramItem,
  EventItem,
  GalleryAlbum,
  ScholarshipAnnouncement,
  ImpactStat,
  DivisionItem,
  OrganizationUnit,
  MemberOfficer,
  PartnerItem,
  CanonicalDivisionName,
} from '../types';
import {
  AppLink,
  BadgeKategori,
  Card,
  FadeInUp,
  LazyImage,
  OfficerAvatar,
  OfficerPortraitFrame,
  PartnerLogoTile,
  SectionBand,
  SectionHeader,
  ThematicVisualCard,
} from './DesignSystemUI';
import {
  GenbiRoleVisualKey,
  ROLE_ILLUSTRATION_BY_KEY,
  getOfficerImageUrl,
  getPostImageUrl,
  getThemeBlurDataUrl,
  getThemeImageUrl,
} from '../utils/mediaRegistry';
// Modal, gallery grid, and lightbox load on demand instead of inflating
// the landing chunk; the grid sits far below the fold, the modal/lightbox
// only render when opened.
const ScholarshipModal = lazy(() =>
  import('./ScholarshipModal').then((m) => ({ default: m.ScholarshipModal }))
);
const GalleryAlbumGrid = lazy(() =>
  import('./GalleryShowcase').then((m) => ({ default: m.GalleryAlbumGrid }))
);
const GalleryAlbumLightbox = lazy(() =>
  import('./GalleryShowcase').then((m) => ({ default: m.GalleryAlbumLightbox }))
);
import {
  isScholarshipOpen,
  getPublicPosts,
  getPublicEvents,
  formatIndonesianDate,
  filterOfficersByUnit,
  resolveDivisionFeaturedVisual,
} from '../utils/cmsLogic';
import {
  Calendar,
  MapPin,
  ArrowRight,
  Building2,
  Handshake,
  GraduationCap,
  MousePointerClick,
  AlertCircle,
} from 'lucide-react';

interface HomePageProps {
  posts: PostItem[];
  programs: ProgramItem[];
  divisions: DivisionItem[];
  events: EventItem[];
  galleryAlbums: GalleryAlbum[];
  scholarship: ScholarshipAnnouncement;
  stats: ImpactStat[];
  orgUnits: OrganizationUnit[];
  members: MemberOfficer[];
  partners: PartnerItem[];
  referenceDate: string;
  scholarshipModalOpen: boolean;
  onOpenScholarshipModal: () => void;
  onCloseScholarshipModal: () => void;
  onNavigate: (path: string) => void;
  onSelectDivisionProgram: (divName: CanonicalDivisionName) => void;
  onSelectUnitTab: (unitId: string) => void;
}

const WILAYAH_CORE_ROLES = [
  'Ketua Umum',
  'Wakil Ketua Umum',
  'Sekretaris Umum',
  'Bendahara Umum',
  'Koordinator Media Wilayah',
] as const;

// Hero kiri ke kanan: Bendahara, Wakil, Ketua, Sekretaris, Koordinator (sesuai prototype Figma/FigCraft). Struktur organisasi di bawah tetap urutan jabatan.
const HERO_CORE_ROLES = [
  'Bendahara Umum',
  'Wakil Ketua Umum',
  'Ketua Umum',
  'Sekretaris Umum',
  'Koordinator Media Wilayah',
] as const;

const HERO_LAYER_Z: Record<string, number> = {
  'Ketua Umum': 50,
  'Wakil Ketua Umum': 44,
  'Sekretaris Umum': 42,
  'Bendahara Umum': 36,
  'Koordinator Media Wilayah': 34,
};

// Susunan grid mobile: baris atas Wakil, Ketua, Sekretaris; baris bawah
// Bendahara dan Koordinator Media mengapit posisi tengah.
const MOBILE_WILAYAH_ROLES = [
  'Wakil Ketua Umum',
  'Ketua Umum',
  'Sekretaris Umum',
  'Bendahara Umum',
  'Koordinator Media Wilayah',
] as const;

const KOMISARIAT_CORE_ROLES = [
  'Koordinator Komisariat',
  'Wakil Koordinator Komisariat',
  'Sekretaris Komisariat',
  'Bendahara Komisariat',
] as const;

interface RolePillarConfig {
  key: GenbiRoleVisualKey;
  index: string;
  eyebrow: string;
  eyebrowClass: string;
  title: string;
  description: string;
  highlights: [string, string, string];
  imageAlt: string;
  fallbackBgClass: string;
}

const ROLE_PILLAR_CONFIGS: RolePillarConfig[] = [
  {
    key: 'frontliners',
    index: '01',
    eyebrow: 'Garda Terdepan Kebanksentralan',
    eyebrowClass: 'text-brand-700',
    title: 'Frontliners',
    description:
      'Mengomunikasikan kelembagaan dan kebijakan Bank Indonesia, gerakan Cinta Bangga Paham (CBP) Rupiah, serta sistem pembayaran digital QRIS kepada mahasiswa dan masyarakat di Maluku.',
    highlights: ['CBP Rupiah', 'Edukasi QRIS', 'Literasi Keuangan'],
    imageAlt:
      'Ilustrasi editorial mahasiswa GenBI Maluku sebagai Frontliners yang menyampaikan literasi Rupiah dan pembayaran digital QRIS',
    fallbackBgClass: 'bg-brand-700',
  },
  {
    key: 'agent-of-changes',
    index: '02',
    eyebrow: 'Penggerak Perubahan Sosial',
    eyebrowClass: 'text-navy-900',
    title: 'Agent of Changes',
    description:
      'Menjadi agen perubahan dan teladan melalui program pengabdian sekolah pesisir, pendampingan UMKM lokal, pelestarian seni budaya, serta konservasi ekosistem bakau Teluk Ambon.',
    highlights: ['Sekolah Pesisir', 'UMKM Lokal', 'Konservasi Bakau'],
    imageAlt:
      'Ilustrasi editorial GenBI Maluku sebagai Agent of Changes dalam aksi penanaman bakau dan pemberdayaan masyarakat pesisir',
    fallbackBgClass: 'bg-navy-900',
  },
  {
    key: 'future-leaders',
    index: '03',
    eyebrow: 'Calon Pemimpin Masa Depan',
    eyebrowClass: 'text-teal-700',
    title: 'Future Leaders',
    description:
      'Menyiapkan pemimpin masa depan di berbagai bidang keilmuan yang berintegritas, berwawasan kebangsaan, dan mampu memberikan kontribusi nyata bagi kemajuan daerah.',
    highlights: ['Kepemimpinan', 'Integritas', 'Kontribusi Daerah'],
    imageAlt:
      'Ilustrasi editorial mahasiswa GenBI Maluku sebagai Future Leaders dengan visi kepemimpinan kepulauan',
    fallbackBgClass: 'bg-teal-700',
  },
];

const RoleCoverIllustration: React.FC<{
  pillar: RolePillarConfig;
  isTabletWide?: boolean;
}> = ({ pillar, isTabletWide = false }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = ROLE_ILLUSTRATION_BY_KEY[pillar.key];

  return (
    <div
      className={`w-full overflow-hidden border-b border-line bg-surface relative ${
        isTabletWide
          ? 'aspect-[4/3] md:aspect-auto md:h-full md:min-h-[220px] md:border-b-0 md:border-r lg:aspect-[4/3] lg:h-auto lg:border-r-0 lg:border-b'
          : 'aspect-[4/3]'
      }`}
    >
      {!imgFailed && src ? (
        <div className="w-full h-full hover-media-zoom">
          <LazyImage
            src={src}
            alt={pillar.imageAlt}
            loading="lazy"
            onError={() => setImgFailed(true)}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover object-center"
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={`w-full h-full ${pillar.fallbackBgClass} flex items-center justify-center p-6 text-white/90`}
        >
          <span className="font-display text-2xl font-bold tracking-tight">
            {pillar.title}
          </span>
        </div>
      )}
    </div>
  );
};

export const HomePage: React.FC<HomePageProps> = ({
  posts,
  programs,
  divisions,
  events,
  galleryAlbums,
  stats,
  scholarship,
  orgUnits,
  members,
  partners,
  referenceDate,
  scholarshipModalOpen,
  onOpenScholarshipModal,
  onCloseScholarshipModal,
  onNavigate,
  onSelectDivisionProgram,
  onSelectUnitTab,
}) => {
  const publishedPosts = getPublicPosts(posts).slice(0, 3);
  const upcomingEvents = getPublicEvents(events, {
    referenceDate,
    onlyUpcoming: true,
  }).slice(0, 3);
  const scholarshipActive = isScholarshipOpen(scholarship, referenceDate);
  const activeOrgUnits = orgUnits.filter((u) => u.active);
  const verifiedPartners = partners.filter((p) => p.verifiedPermission);
  const featuredGalleryAlbums = galleryAlbums.slice(0, 3);
  const verifiedStats = stats.filter((s) => s.verified);
  const coreOfficers = HERO_CORE_ROLES.map((role) =>
    members.find((m) => m.unitId === 'unit-wilayah' && m.role === role)
  ).filter((m): m is MemberOfficer => Boolean(m));
  const mobileWilayahOfficers = MOBILE_WILAYAH_ROLES.map((role) =>
    coreOfficers.find((o) => o.role === role)
  ).filter((m): m is MemberOfficer => Boolean(m));
  const [activeOfficerId, setActiveOfficerId] = useState<string | null>(null);
  const activeOfficer = coreOfficers.find((o) => o.id === activeOfficerId) ?? null;
  const [activeHomeAlbumId, setActiveHomeAlbumId] = useState<string | null>(null);
  const beritaScrollRef = useRef<HTMLDivElement>(null);
  const agendaScrollRef = useRef<HTMLDivElement>(null);

  // Autoplay geser berita di mobile saja; berhenti saat disentuh/difokuskan,
  // saat tab tersembunyi, dan bila pengguna memilih reduced motion.
  useEffect(() => {
    const el = beritaScrollRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let paused = false;
    const pause = () => { paused = true; };
    const resume = () => { paused = false; };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', resume);
    const id = window.setInterval(() => {
      if (paused || document.hidden || window.innerWidth >= 1024) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const next = el.scrollLeft + el.clientWidth * 0.8;
      el.scrollTo({ left: next >= max - 8 ? 0 : next, behavior: 'smooth' });
    }, 4500);
    return () => {
      window.clearInterval(id);
      el.removeEventListener('pointerenter', pause);
      el.removeEventListener('pointerleave', resume);
      el.removeEventListener('focusin', pause);
      el.removeEventListener('focusout', resume);
    };
  }, []);

  // Agenda memakai logika autoplay yang sama dengan berita di mobile.
  useEffect(() => {
    const el = agendaScrollRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let paused = false;
    const pause = () => { paused = true; };
    const resume = () => { paused = false; };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', resume);
    const id = window.setInterval(() => {
      if (paused || document.hidden || window.innerWidth >= 1024) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const next = el.scrollLeft + el.clientWidth * 0.8;
      el.scrollTo({ left: next >= max - 8 ? 0 : next, behavior: 'smooth' });
    }, 4500);
    return () => {
      window.clearInterval(id);
      el.removeEventListener('pointerenter', pause);
      el.removeEventListener('pointerleave', resume);
      el.removeEventListener('focusin', pause);
      el.removeEventListener('focusout', resume);
    };
  }, []);

  return (
    <>
      {/* CONDITIONAL TOP STRIP FOR OPEN SCHOLARSHIP */}
      {scholarshipActive && (
        <div className="bg-navy-900 text-paper py-2.5 px-4 sm:px-6 md:px-8">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-gold-500">
                Pengumuman Prioritas
              </span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="font-medium text-white">
                {scholarship.batchTitle} sedang dibuka hingga{' '}
                <strong>{formatIndonesianDate(scholarship.endsAt)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenScholarshipModal}
              className="text-gold-500 hover-link-underline font-semibold whitespace-nowrap shrink-0 text-left cursor-pointer"
            >
              Lihat informasi pendaftaran →
            </button>
          </div>
        </div>
      )}

      <div>
        {/* 1. HERO SECTION — Palet Terang Asli (Kertas Hangat) + Latar Gradien & Geometris Halus Bergaya Strive */}
        <section className="relative overflow-hidden hero-strive-surface py-10 sm:py-12 lg:py-14">

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8">
            <FadeInUp
              animateOnMount
              yOffset={22}
              className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-12 items-stretch"
            >
              {/* Left Column: Clean Institutional Proposition & Dual CTA. Both hero
                  columns stretch to the same row height and spread their content
                  top-to-bottom so the text block and the figure block align. */}
              <div className="md:col-span-7 lg:col-span-6 flex h-full flex-col justify-between gap-5">
                <div className="text-xs font-semibold tracking-wider uppercase text-brand-700">
                  Komunitas Penerima Beasiswa Bank Indonesia · Provinsi Maluku
                </div>
                <h1
                  className="text-3xl sm:text-4xl lg:text-[2.45rem] font-bold text-ink leading-[1.14] tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Generasi Muda Maluku untuk Literasi Rupiah dan Kemandirian Negeri
                </h1>
                <p className="text-base text-ink-muted leading-relaxed max-w-2xl">
                  Menghimpun mahasiswa penerima Bantuan Pendidikan Bank Indonesia dari{' '}
                  <strong className="font-semibold text-ink">Universitas Pattimura</strong>,{' '}
                  <strong className="font-semibold text-ink">UKIM</strong>, dan{' '}
                  <strong className="font-semibold text-ink">UIN A. M. Sangadji</strong>{' '}
                  sebagai Frontliners, Agent of Changes, dan Future Leaders di Provinsi Maluku.
                </p>

                {/* Focused Institutional CTA Pair (Original Maroon Palette) */}
                <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
                  <AppLink
                    to="/#bantuan-pendidikan"
                    onNavigate={onNavigate}
                    className="group px-5 sm:px-6 py-3 rounded-xl text-sm font-semibold bg-brand-700 text-white hover:bg-brand-800 hover-btn-glide shadow-sm hover:shadow-md inline-flex items-center gap-2"
                  >
                    {scholarshipActive
                      ? 'Info Bantuan Pendidikan BI'
                      : 'Cek Info Bantuan Pendidikan'}{' '}
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                  </AppLink>

                  <AppLink
                    to="/tentang"
                    onNavigate={onNavigate}
                    className="px-5 sm:px-6 py-3 rounded-xl text-sm font-semibold border-2 border-brand-700 text-brand-700 bg-white/75 hover:bg-brand-700/5 hover-btn-glide"
                  >
                    Tentang GenBI Maluku
                  </AppLink>
                </div>

              </div>

              {/* Right Column: five SEPARATE transparent cutouts standing in one
                  overlapping row directly on the hero background: no frame,
                  no container, no crop; each figure's silhouette is its own
                  boundary. Left to right: Bendahara, Wakil, Ketua, Sekretaris,
                  Koordinator. Default layering puts the Ketua on top, Wakil and
                  Sekretaris in the middle, and Bendahara and Koordinator at the
                  back; hovering/focusing a figure lifts it above the row and
                  the nameplate below announces its name. */}
              <div className="hidden md:col-span-5 md:flex lg:col-span-6 flex-col justify-between gap-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Pengurus Inti Wilayah
                  </p>
                  <p className="text-xs text-ink-muted font-medium">Periode 2026–2027</p>
                </div>
                <div className="relative">
                  <div
                    className="flex items-end justify-center pt-2"
                    onMouseLeave={() => setActiveOfficerId(null)}
                  >
                    {coreOfficers.map((officer, idx) => {
                      const isActive = activeOfficerId === officer.id;
                      return (
                        <article
                          key={officer.id}
                          tabIndex={0}
                          aria-label={`${officer.name}, ${officer.role}`}
                          onMouseEnter={() => setActiveOfficerId(officer.id)}
                          onFocus={() => setActiveOfficerId(officer.id)}
                          className={`pointer-events-none relative aspect-square w-[23%] shrink-0 transition-all duration-300 origin-bottom sm:w-[30%] ${
                            idx > 0 ? '-ml-[3%] sm:-ml-[8%]' : ''
                          } ${
                            isActive
                              ? 'scale-[1.04] brightness-100 saturate-100'
                              : activeOfficerId
                                ? 'brightness-[0.85] saturate-[0.85]'
                                : 'brightness-100 saturate-100'
                          }`}
                          style={{ zIndex: isActive ? 60 : (HERO_LAYER_Z[officer.role] ?? 50 - idx * 10) }}
                        >
                          {/* Plain img, not LazyImage: the shared wrapper paints an opaque
                              surface behind the picture, which would turn these transparent
                              cutouts back into visible square tiles. */}
                          <img
                            src={getOfficerImageUrl(officer)}
                            alt=""
                            loading="eager"
                            decoding="async"
                            fetchPriority={idx === 2 ? 'high' : 'low'}
                            draggable={false}
                            className="pointer-events-none h-full w-full origin-top scale-x-[1.15] scale-y-[1.35] object-contain sm:origin-center sm:scale-x-[1.3] sm:scale-y-[1.7]"
                          />
                          {/* Dedicated hit band (one spacing-wide column per
                              officer): transparent parts of neighboring tiles
                              can no longer steal the hover from this face. */}
                          <span
                            aria-hidden="true"
                            onMouseEnter={() => setActiveOfficerId(officer.id)}
                            className="pointer-events-auto absolute inset-y-0 left-1/2 w-[72%] -translate-x-1/2"
                          />
                        </article>
                      );
                    })}
                  </div>
                  <div className="pointer-events-none relative z-[70] mt-2 flex justify-center px-3">
                    <div className="border border-gold-500/70 bg-navy-900/90 px-6 py-2 text-center shadow-lg [clip-path:polygon(6%_0,94%_0,100%_50%,94%_100%,6%_100%,0_50%)]">
                      <p className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.18em] text-white leading-tight">
                        {activeOfficer?.name ?? 'GenBI Maluku'}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-500">
                        {activeOfficer?.role ?? 'Pengurus Inti Wilayah'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile-only: animasi figur khusus desktop diganti grid pengurus statis.
                  Baris atas Wakil, Ketua, Sekretaris; baris bawah Bendahara dan Media. */}
              <div className="space-y-3 md:hidden">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Pengurus Wilayah
                  </p>
                  <p className="text-xs text-ink-muted font-medium">Periode 2026–2027</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {mobileWilayahOfficers.map((officer, idx) => (
                    <Card
                      key={officer.id}
                      className={`overflow-hidden ${idx === 4 ? 'col-start-3' : ''}`}
                    >
                      <OfficerPortraitFrame member={officer} roleFallback={officer.role} />
                      <div className="space-y-0.5 p-2.5">
                        <p className="text-xs font-bold leading-tight text-ink">{officer.name}</p>
                        <p className="text-[11px] font-medium leading-tight text-teal-700">{officer.role}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </FadeInUp>
          </div>
        </section>

        {/* 2. MITRA & KOLABORASI KELEMBAGAAN — Arsha #clients Strip Directly Under Hero (bg-surface / #F1EDE6) */}
        {verifiedPartners.length > 0 && (
          <SectionBand
            variant="surface"
            ariaLabel="Mitra dan Kolaborasi Kelembagaan"
            className="py-7 md:py-8 lg:py-9"
            innerClassName="space-y-4"
          >
            <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700">
              <Handshake className="w-4 h-4" aria-hidden="true" />
              <span>Mitra & Kolaborasi Kelembagaan</span>
            </div>

            <div
              className="partner-marquee-viewport relative overflow-hidden py-1"
              aria-label="Logo Mitra dan Kolaborasi Kelembagaan"
            >
              {/* Soft left & right edge fade matching bg-surface (#F1EDE6) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 bg-gradient-to-r from-surface to-transparent z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-surface to-transparent z-10"
              />

              <div className="partner-marquee-track">
                {/* Half A: Primary accessible set + visual fill cycle for wide desktop screens */}
                <div className="flex items-center gap-6 sm:gap-10 pr-6 sm:pr-10 shrink-0">
                  {verifiedPartners.map((partner) => (
                    <PartnerLogoTile key={`primary-${partner.id}`} partner={partner} />
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="partner-marquee-duplicate flex items-center gap-6 sm:gap-10 pr-6 sm:pr-10 shrink-0"
                >
                  {verifiedPartners.map((partner) => (
                    <PartnerLogoTile
                      key={`fill-${partner.id}`}
                      partner={partner}
                      decorative
                    />
                  ))}
                </div>

                {/* Half B: Exact seamless mirror of Half A so translate3d(-50%) loops invisibly */}
                <div
                  aria-hidden="true"
                  className="partner-marquee-duplicate flex items-center gap-6 sm:gap-10 pr-6 sm:pr-10 shrink-0"
                >
                  {verifiedPartners.map((partner) => (
                    <PartnerLogoTile
                      key={`loop-a-${partner.id}`}
                      partner={partner}
                      decorative
                    />
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className="partner-marquee-duplicate flex items-center gap-6 sm:gap-10 pr-6 sm:pr-10 shrink-0"
                >
                  {verifiedPartners.map((partner) => (
                    <PartnerLogoTile
                      key={`loop-b-${partner.id}`}
                      partner={partner}
                      decorative
                    />
                  ))}
                </div>
              </div>
            </div>
          </SectionBand>
        )}

        {/* STATISTIK KOMUNITAS — bukti dampak terverifikasi (pola editorial Indonesia Mengajar: hero -> statistik) */}
        {verifiedStats.length > 0 && (
          <SectionBand variant="navy" className="py-10 md:py-12" ariaLabel="Statistik komunitas GenBI Maluku">
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold tracking-wider uppercase text-gold-500">
                  Jejak Komunitas dalam Angka
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-white" style={{ textWrap: 'balance' }}>
                  Dampak yang Terverifikasi
                </h2>
              </div>
              <dl className="grid grid-cols-3 gap-3 sm:gap-6">
                {verifiedStats.map((stat) => (
                  <div key={stat.id} className="border-t-2 border-gold-500/60 pt-4 space-y-1">
                    <dd className="font-display text-xl font-bold text-gold-500 sm:text-3xl">{stat.value}</dd>
                    <dt className="text-xs font-semibold text-white sm:text-sm">{stat.label}</dt>
                    <p className="text-[10px] text-white/60 sm:text-xs">{stat.period}</p>
                  </div>
                ))}
              </dl>
            </div>
          </SectionBand>
        )}

        {/* 3. TIGA PILAR UTAMA — FRONTLINERS, AGENT OF CHANGES, FUTURE LEADERS (DESAIN A / bg-paper) */}
        <SectionBand
          variant={verifiedPartners.length > 0 ? 'paper' : 'surface'}
          ariaLabel="Frontliners, Agent of Changes, Future Leaders"
          className="py-10 md:py-12 lg:py-16"
          innerClassName="space-y-10 md:space-y-12"
        >
          <SectionHeader
            align="center"
            eyebrow="Tiga Peran Utama GenBI Maluku"
            title="Frontliners, Agent of Changes, Future Leaders"
          />

          <div className="grid grid-cols-3 gap-2 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            {ROLE_PILLAR_CONFIGS.map((pillar, idx) => {
              const isThirdTabletSpan = idx === 2;
              return (
                <FadeInUp
                  key={pillar.key}
                  delay={idx * 0.08}
                  yOffset={22}
                  className={isThirdTabletSpan ? 'md:col-span-2 lg:col-span-1' : ''}
                >
                  <article
                    className={`group h-full overflow-hidden rounded-xl bg-white border border-line shadow-2xs hover-card-lift ${
                      isThirdTabletSpan
                        ? 'flex flex-col md:grid md:grid-cols-12 lg:flex lg:flex-col'
                        : 'flex flex-col'
                    }`}
                  >
                    <div
                      className={
                        isThirdTabletSpan ? 'md:col-span-5 lg:w-full' : 'w-full'
                      }
                    >
                      <RoleCoverIllustration
                        pillar={pillar}
                        isTabletWide={isThirdTabletSpan}
                      />
                    </div>

                    <div
                      className={`p-3 sm:p-7 flex-1 flex flex-col justify-between gap-2 sm:gap-5 ${
                        isThirdTabletSpan ? 'md:col-span-7' : ''
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="hidden items-baseline justify-between gap-3 sm:flex">
                          <div
                            className={`text-[10px] font-semibold uppercase tracking-wider sm:text-xs ${pillar.eyebrowClass}`}
                          >
                            {pillar.eyebrow}
                          </div>
                          <span className="font-display text-sm font-bold text-ink/20 tabular-nums select-none shrink-0 sm:text-xl">
                            {pillar.index}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-ink leading-snug sm:text-xl">
                          {pillar.title}
                        </h3>
                        <p className="hidden text-sm text-ink-muted leading-relaxed sm:block">
                          {pillar.description}
                        </p>
                      </div>

                      <div className="hidden border-t border-line pt-4 text-xs font-medium text-ink-muted sm:block">
                        {pillar.highlights[0]}
                        <span aria-hidden="true" className="mx-1.5 text-ink-muted/45">
                          ·
                        </span>
                        {pillar.highlights[1]}
                        <span aria-hidden="true" className="mx-1.5 text-ink-muted/45">
                          ·
                        </span>
                        {pillar.highlights[2]}
                      </div>
                    </div>
                  </article>
                </FadeInUp>
              );
            })}
          </div>
        </SectionBand>

        {/* 4. LIMA DIVISI & PROGRAM UNGGULAN — Arsha #services Elevated Icon Cards (DESAIN B / bg-surface) */}
        <SectionBand variant="surface" className="py-10 md:py-12 lg:py-16">
          <SectionHeader
            align="left"
            eyebrow="Fokus Kerja Lima Divisi Kanonis"
            title="Divisi & Program Unggulan GenBI Maluku"
            action={
              <AppLink
                to="/program"
                onNavigate={onNavigate}
                className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1"
              >
                Semua program kerja
              </AppLink>
            }
          />

          <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:gap-5 lg:grid-cols-5">
            {divisions.map((div, idx) => {
              const featuredVisual = resolveDivisionFeaturedVisual(
                div.name,
                programs,
                posts
              );
              const latestProg = featuredVisual.program;
              const coverImageSrc = getThemeImageUrl(
                featuredVisual.imageTheme,
                featuredVisual.imageUrl
              );
              const isOddTrailingOnTablet =
                idx === divisions.length - 1 && divisions.length % 2 === 1;
              return (
                <FadeInUp
                  key={div.id}
                  delay={idx * 0.06}
                  yOffset={20}
                  className={isOddTrailingOnTablet ? 'md:col-span-2 lg:col-span-1' : ''}
                >
                  <Card
                    className={`group h-full overflow-hidden shadow-2xs hover-card-lift ${
                      isOddTrailingOnTablet
                        ? 'flex flex-col md:grid md:grid-cols-12 lg:flex lg:flex-col'
                        : 'flex flex-col'
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden bg-surface border-b border-line shrink-0 ${
                        isOddTrailingOnTablet
                          ? 'w-full h-48 sm:h-52 md:col-span-5 md:h-full md:min-h-[240px] md:border-b-0 md:border-r lg:w-full lg:h-36 lg:min-h-0 lg:border-r-0 lg:border-b'
                          : 'w-full h-28 sm:h-44 lg:h-36'
                      }`}
                    >
                      <div className="w-full h-full hover-media-zoom">
                        <LazyImage
                          src={coverImageSrc}
                          blurDataUrl={getThemeBlurDataUrl(featuredVisual.imageTheme)}
                          alt={featuredVisual.altText}
                          loading="lazy"
                          decoding="async"
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 via-black/20 to-transparent z-10"
                      />
                      <div className="absolute top-3.5 left-3.5 z-20 rounded-full shadow-sm">
                        <BadgeKategori category={div.name} />
                      </div>
                    </div>

                    <div
                      className={`p-4 flex-1 flex flex-col justify-between gap-4 ${
                        isOddTrailingOnTablet ? 'md:col-span-7' : ''
                      }`}
                    >
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold text-brand-700 leading-snug sm:text-base">
                          Divisi {div.name}
                        </h3>

                        {latestProg && (
                          <div className="p-3 rounded-lg bg-surface border border-line text-xs space-y-1">
                            <div className="text-xs font-semibold text-ink-muted">
                              Program Unggulan Terkait:
                            </div>
                            <div className="font-bold text-ink">{latestProg.title}</div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-line flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDivisionProgram(div.name);
                            onNavigate('/program');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={`Lihat program kerja Divisi ${div.name}`}
                          className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          Lihat program →
                        </button>
                      </div>
                    </div>
                  </Card>
                </FadeInUp>
              );
            })}
          </div>
        </SectionBand>

        {/* 5. BERITA TERBARU & AGENDA TERDEKAT — DESAIN A (Kertas Hangat / bg-paper) */}
        <SectionBand variant="paper" className="py-10 md:py-12 lg:py-16">
          <SectionHeader
            align="left"
            eyebrow="Publikasi & Kalender Komunitas"
            title="Berita Terbaru & Agenda Terdekat"
            action={
              <AppLink
                to="/berita"
                onNavigate={onNavigate}
                className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1"
              >
                Arsip Berita
              </AppLink>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10">
            {/* Left 8 Cols: Berita Terbaru. Di mobile menjadi satu baris yang
                bisa digeser manual atau bergeser otomatis. */}
            <div className="space-y-3 lg:col-span-8">
              <h3 className="text-base font-bold text-ink">Berita Terbaru</h3>
            <div
              ref={beritaScrollRef}
              tabIndex={0}
              aria-label="Berita terbaru, geser untuk menelusuri"
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-brand-700 lg:grid lg:snap-none lg:gap-8 lg:overflow-visible lg:pb-0"
            >
              {publishedPosts.map((post, idx) => (
                <FadeInUp
                  key={post.id}
                  delay={idx * 0.06}
                  yOffset={18}
                  className="h-full w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-full"
                >
                  <Card
                    as="article"
                    className="group h-full overflow-hidden shadow-2xs hover-card-lift"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                      <div className="sm:col-span-4 bg-surface overflow-hidden">
                        <div className="w-full h-40 hover-media-zoom sm:h-full">
                          <LazyImage
                            src={getPostImageUrl(post)}
                            blurDataUrl={getThemeBlurDataUrl(post.imageTheme)}
                            alt={post.imageCaption || post.title}
                            loading="lazy"
                            decoding="async"
                            containerClassName="w-full h-full"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5 mb-2.5 text-sm text-ink-muted">
                            <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                              Berita
                            </span>
                            <BadgeKategori category={post.category} />
                            <span>{formatIndonesianDate(post.publishedAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.unitLabel}</span>
                          </div>
                          <h3 className="text-xl font-bold text-brand-700 mb-2 leading-snug line-clamp-2 sm:line-clamp-none">
                            <AppLink
                              to={`/berita/${post.slug}`}
                              onNavigate={onNavigate}
                              className="hover-link-underline"
                            >
                              {post.title}
                            </AppLink>
                          </h3>
                          <p className="text-sm text-ink leading-relaxed line-clamp-3 sm:line-clamp-none">{post.summary}</p>
                        </div>
                        <div>
                          <AppLink
                            to={`/berita/${post.slug}`}
                            onNavigate={onNavigate}
                            ariaLabel={`Baca selengkapnya: ${post.title}`}
                            className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1"
                          >
                            Baca selengkapnya →
                          </AppLink>
                        </div>
                      </div>
                    </div>
                  </Card>
                </FadeInUp>
              ))}
            </div>
            </div>

            {/* Right 4 Cols: Agenda Terdekat. Di mobile menjadi satu baris geser
                dengan autoplay yang sama seperti berita; di desktop tetap bertumpuk. */}
            <div className="lg:col-span-4 space-y-5">
              <h3 className="text-base font-bold text-ink">Agenda Terdekat</h3>
              <div
                ref={agendaScrollRef}
                tabIndex={0}
                aria-label="Agenda terdekat, geser untuk menelusuri"
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-brand-700 lg:grid lg:grid-cols-1 lg:snap-none lg:overflow-visible lg:pb-0"
              >
                {upcomingEvents.map((evt, idx) => (
                  <FadeInUp
                    key={evt.id}
                    delay={idx * 0.06}
                    yOffset={18}
                    className={`h-full w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-full ${
                      idx === upcomingEvents.length - 1 &&
                      upcomingEvents.length % 2 === 1
                        ? 'md:col-span-2 lg:col-span-1'
                        : ''
                    }`}
                  >
                    <div className="h-full p-5 rounded-xl bg-white border border-line shadow-2xs hover:border-brand-700/35 hover:shadow-sm transition-[border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Agenda
                          </span>
                          <BadgeKategori category={evt.divisionName} />
                        </span>
                        <span className="text-xs font-semibold text-brand-700">
                          {formatIndonesianDate(evt.date)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-ink leading-snug line-clamp-2 sm:line-clamp-none">{evt.title}</h3>
                      <div className="text-xs text-ink-muted space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                          <span>{evt.timeRange}</span>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-700 shrink-0 mt-0.5" />
                          <span>{evt.location}</span>
                        </div>
                      </div>
                      <p className="text-sm text-ink leading-relaxed line-clamp-3 sm:line-clamp-none">{evt.summary}</p>
                    </div>
                  </FadeInUp>
                ))}
              </div>

              {/* Kutipan / Testimoni Block */}
              <FadeInUp delay={0.12} yOffset={16}>
                <blockquote className="p-6 rounded-xl bg-navy-900 text-white space-y-3 shadow-sm">
                  <p className="text-sm italic leading-relaxed text-white/90 font-display">
                    “Melalui kolaborasi lima divisi di GenBI Maluku, kami berupaya menghadirkan edukasi Rupiah dan pengabdian masyarakat yang relevan dengan kebutuhan kepulauan.”
                  </p>
                  <footer className="text-xs text-gold-500 font-semibold">
                   Rivaldo Wattimena, Ketua Umum GenBI Maluku
                  </footer>
                </blockquote>
              </FadeInUp>
            </div>
          </div>
        </SectionBand>

        {/* 6. STRUKTUR WILAYAH & 3 KOMISARIAT KAMPUS — DESAIN B (Krem Lembut / bg-surface) */}
        <SectionBand variant="surface" className="py-10 md:py-12 lg:py-16" innerClassName="space-y-12">
          <SectionHeader
            align="center"
            eyebrow="Kepengurusan GenBI Maluku"
            title="Pengurus Wilayah & Tiga Komisariat Kampus"
            action={
              <AppLink
                to="/tentang#pengurus-komisariat"
                onNavigate={onNavigate}
                className="text-sm font-semibold text-teal-700 hover-link-underline whitespace-nowrap shrink-0"
              >
                Lihat Pengurus & Komisariat →
              </AppLink>
            }
          />

          {/* PENGURUS INTI WILAYAH (5 KARTU POTRET HORIZONTAL) */}
          {(() => {
            const wilayahUnit = activeOrgUnits.find((u) => u.scope === 'wilayah');
            if (!wilayahUnit) return null;
            const wilayahOfficers = filterOfficersByUnit(members, wilayahUnit.id);

            return (
              <div className="hidden space-y-5 md:block" aria-labelledby="tingkat-1-wilayah-heading">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                      Pengurus Inti Wilayah · Periode {wilayahUnit.period}
                    </div>
                    <h3
                      id="tingkat-1-wilayah-heading"
                      className="text-xl sm:text-2xl font-bold text-ink"
                    >
                      {wilayahUnit.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectUnitTab(wilayahUnit.id);
                      onNavigate('/tentang#pengurus-komisariat');
                    }}
                    aria-label={`Lihat struktur lengkap ${wilayahUnit.name}`}
                    className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
                  >
                    Lihat Struktur Wilayah →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-5">
                  {WILAYAH_CORE_ROLES.map((roleTitle, idx) => {
                    const officer = wilayahOfficers.find(
                      (m) =>
                        m.divisionName === 'Pengurus Inti' &&
                        m.role.toLowerCase() === roleTitle.toLowerCase()
                    );

                    return (
                      <FadeInUp
                        key={roleTitle}
                        delay={idx * 0.05}
                        yOffset={18}
                      >
                        <Card className="group h-full overflow-hidden flex flex-col shadow-2xs hover-card-lift">
                          <OfficerPortraitFrame
                            member={officer}
                            roleFallback={roleTitle}
                          />
                          <div className="p-4 flex flex-col justify-between flex-1 space-y-1.5">
                            <div className="space-y-1">
                              <div className="text-xs font-semibold text-teal-700 leading-snug">
                                {roleTitle}
                              </div>
                              <h4 className="text-sm sm:text-base font-bold text-ink leading-snug">
                                {officer ? officer.name : 'Menunggu pembaruan'}
                              </h4>
                            </div>
                            {officer && (
                              <div className="text-xs text-ink-muted truncate pt-1">
                                {officer.major}
                              </div>
                            )}
                          </div>
                        </Card>
                      </FadeInUp>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* TIGA KOMISARIAT KAMPUS MITRA (2 KOLOM SEIMBANG DI TABLET, 3 KOLOM DI DESKTOP) */}
          <FadeInUp
            className="pt-2 space-y-5"
            ariaLabelledBy="tingkat-2-komisariat-heading"
          >
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                Komisariat Kampus Mitra
              </div>
              <h3
                id="tingkat-2-komisariat-heading"
                className="text-xl sm:text-2xl font-bold text-ink"
              >
                Tiga Komisariat Kampus GenBI Maluku
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {activeOrgUnits
                .filter((u) => u.scope === 'komisariat')
                .map((unit, idx, list) => {
                  const unitOfficers = filterOfficersByUnit(members, unit.id);
                  const accentByUnit: Record<string, string> = {
                    'unit-unpatti': '#671E2B',
                    'unit-ukim': '#0F766E',
                    'unit-uin': '#162444',
                  };
                  const accent = accentByUnit[unit.id] ?? '#671E2B';

                  return (
                    <FadeInUp
                      key={unit.id}
                      delay={idx * 0.07}
                      yOffset={20}
                      className=""
                    >
                      <Card className="h-full overflow-hidden p-4 flex flex-col justify-between space-y-3 shadow-2xs hover-card-lift sm:p-6 sm:space-y-5">
                        <div
                          aria-hidden="true"
                          className="-mx-4 -mt-4 mb-1 h-1.5 sm:-mx-6 sm:-mt-6"
                          style={{ backgroundColor: accent }}
                        />
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <span className="inline-flex rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-brand-700 sm:text-xs">
                                Periode {unit.period}
                              </span>
                              <h4 className="text-base font-bold text-ink leading-snug sm:text-xl">
                                {unit.name}
                              </h4>
                              <p className="hidden text-sm leading-relaxed text-ink-muted sm:block">
                                {unit.description}
                              </p>
                            </div>
                            <div
                              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white sm:flex"
                              style={{ backgroundColor: accent }}
                            >
                              <Building2 className="w-5 h-5" />
                            </div>
                          </div>

                          <div className="pt-4 border-t border-line space-y-3">
                            <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                              Pengurus Inti Komisariat
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
                              {KOMISARIAT_CORE_ROLES.map((roleTitle) => {
                                const officer = unitOfficers.find(
                                  (m) =>
                                    m.divisionName === 'Pengurus Inti' &&
                                    m.role.toLowerCase() === roleTitle.toLowerCase()
                                );

                                return (
                                  <div
                                    key={roleTitle}
                                    className="flex w-full flex-col items-center gap-1.5 text-center text-sm sm:flex-row sm:items-center sm:gap-3 sm:text-left"
                                  >
                                    {officer ? (
                                      <OfficerAvatar member={officer} size="sm" />
                                    ) : (
                                      <div
                                        aria-hidden="true"
                                        className="w-10 h-10 rounded-full bg-surface border border-line shrink-0"
                                      />
                                    )}
                                    <div className="w-full min-w-0 flex-1 text-center sm:w-auto sm:text-left">
                                      <div className="text-[11px] font-semibold leading-tight text-ink break-words sm:text-sm sm:truncate">
                                        {officer ? officer.name : 'Menunggu pembaruan'}
                                      </div>
                                      <div className="mt-0.5 text-[11px] font-medium leading-snug text-teal-700 sm:text-xs">
                                        {roleTitle}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-line">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectUnitTab(unit.id);
                              onNavigate('/tentang#pengurus-komisariat');
                            }}
                            aria-label={`Lihat struktur lengkap ${unit.name}`}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg bg-surface px-3 text-center text-xs font-semibold leading-snug text-teal-700 cursor-pointer hover:bg-line sm:min-h-0 sm:w-auto sm:justify-start sm:bg-transparent sm:px-0 sm:text-left sm:text-sm sm:hover:bg-transparent"
                          >
                            Lihat Struktur Lengkap →
                          </button>
                        </div>
                      </Card>
                    </FadeInUp>
                  );
                })}
            </div>
          </FadeInUp>
        </SectionBand>

        {/* 7. GALERI PILIHAN — DESAIN A (Kertas Hangat / bg-paper) */}
        <SectionBand variant="paper" className="py-10 md:py-12 lg:py-16">
          <SectionHeader
            align="left"
            eyebrow="Arsip Visual Komunitas"
            title="Galeri Kegiatan Pilihan"
            action={
              <AppLink
                to="/galeri"
                onNavigate={onNavigate}
                className="text-sm font-semibold text-teal-700 hover-link-underline"
              >
                Buka Halaman Galeri
              </AppLink>
            }
          />

          <Suspense
            fallback={
              <div className="h-64 rounded-2xl bg-surface animate-pulse" aria-hidden="true" />
            }
          >
            <GalleryAlbumGrid
              albums={featuredGalleryAlbums}
              onSelectAlbum={(album) => setActiveHomeAlbumId(album.id)}
              compact
            />
          </Suspense>

          {activeHomeAlbumId && (
            <Suspense fallback={null}>
              <GalleryAlbumLightbox
                albums={featuredGalleryAlbums}
                activeAlbumId={activeHomeAlbumId}
                onSelectAlbumId={setActiveHomeAlbumId}
                onViewAllGallery={() => onNavigate('/galeri')}
              />
            </Suspense>
          )}
        </SectionBand>

        {/* 8. CALL TO ACTION: BANTUAN PENDIDIKAN BI — Kartu Biru Tua (#1B2A4A) di Dalam Section Krem Lembut (bg-surface) */}
        <SectionBand
          variant="surface"
          id="bantuan-pendidikan"
          ariaLabel="Informasi Bantuan Pendidikan Bank Indonesia"
          className="py-10 md:py-14 lg:py-16 scroll-mt-24"
        >
          <button
            type="button"
            onClick={onOpenScholarshipModal}
            className="w-full text-left group rounded-2xl bg-navy-900 hover:bg-navy-800 text-white p-6 sm:p-7 md:p-8 lg:p-10 border border-white/10 hover:border-gold-500/35 shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-[background-color,border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700 cursor-pointer"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-8">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-gold-500">
                    <GraduationCap className="w-4 h-4" /> Bantuan Pendidikan Bank Indonesia
                  </span>
                  <span aria-hidden="true" className="text-white/35">
                    ·
                  </span>
                  {scholarshipActive ? (
                    <span className="text-white/90">
                      Periode {formatIndonesianDate(scholarship.startsAt)} –{' '}
                      {formatIndonesianDate(scholarship.endsAt)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-300">
                      <AlertCircle className="w-3.5 h-3.5" /> Pendaftaran telah ditutup
                    </span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug group-hover:text-gold-500 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                  {scholarship.batchTitle}
                </h2>

                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Untuk mahasiswa aktif Universitas Pattimura, UKIM, dan UIN A. M. Sangadji. Situs ini hanya menyediakan informasi resmi dan tidak memungut biaya atau menyimpan berkas pribadi pendaftar.
                </p>
              </div>

              <div className="shrink-0 flex flex-col sm:items-end gap-2.5">
                <span className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold bg-gold-500 text-ink group-hover:bg-gold-600 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shadow-sm">
                  {scholarshipActive
                    ? 'Lihat Syarat, Alur & FAQ'
                    : 'Lihat Arsip Informasi'}{' '}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                </span>
                <span className="text-xs text-white/75 inline-flex items-center gap-1.5">
                  <MousePointerClick className="w-3.5 h-3.5 text-gold-500" /> Klik section ini untuk membuka rincian pop-up
                </span>
              </div>
            </div>
          </button>
        </SectionBand>

        {/* TABBED POP-UP FOR BANTUAN PENDIDIKAN BI */}
        {scholarshipModalOpen && (
          <Suspense fallback={null}>
            <ScholarshipModal
              isOpen={scholarshipModalOpen}
              scholarship={scholarship}
              referenceDate={referenceDate}
              onClose={onCloseScholarshipModal}
            />
          </Suspense>
        )}
      </div>
    </>
  );
};
