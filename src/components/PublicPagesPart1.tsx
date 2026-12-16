import React, { useState } from 'react';
import {
  PostItem,
  ProgramItem,
  EventItem,
  GalleryAlbum,
  DivisionItem,
  MemberOfficer,
  OrganizationUnit,
  CanonicalDivisionName,
  CategoryBadge,
} from '../types';
import {
  AppLink,
  BadgeKategori,
  Breadcrumb,
  Button,
  Card,
  FadeInUp,
  LazyImage,
  OfficerAvatar,
  PageTitleBlock,
  SectionBand,
  ThematicVisualCard,
} from './DesignSystemUI';
import { getPostImageUrl, getThemeBlurDataUrl } from '../utils/mediaRegistry';
import {
  getPublicPosts,
  getPublicEvents,
  filterProgramsByDivision,
  filterOfficersByUnit,
  formatIndonesianDate,
  getGalleryCategories,
  filterGalleryAlbums,
} from '../utils/cmsLogic';
import {
  Search,
  ArrowLeft,
  Calendar,
  User,
  Clock,
  MapPin,
  CheckCircle2,
  BookOpen,
  GraduationCap,
  Building2,
} from 'lucide-react';
import { ArticleCardShareFooter, ArticleShareBar } from './ArticleShareBar';
import { GalleryAlbumGrid, GalleryAlbumLightbox } from './GalleryShowcase';

// ============================================================================
// PAGE 2: TENTANG KAMI (Profil, Sejarah, Visi Misi, Struktur Pengurus Wilayah &
//         3 Komisariat Kampus (#pengurus-komisariat), serta Pojok Edukasi BI Corner)
// ============================================================================
export const AboutPage: React.FC<{
  members: MemberOfficer[];
  orgUnits: OrganizationUnit[];
  selectedUnitId: string;
  onSelectUnitId: (unitId: string) => void;
  onNavigate: (path: string) => void;
}> = ({ members, orgUnits, selectedUnitId, onSelectUnitId, onNavigate }) => {
  const [officerQuery, setOfficerQuery] = useState<string>('');
  const [groupLimits, setGroupLimits] = useState<Record<string, number>>({});

  const activeUnit =
    orgUnits.find((u) => u.id === selectedUnitId) || orgUnits[0];
  const visibleOfficers = filterOfficersByUnit(
    members,
    activeUnit.id,
    officerQuery
  );

  const officerGroups = [
    {
      title: 'Pengurus Inti',
      members: visibleOfficers.filter((m) => m.divisionName === 'Pengurus Inti'),
    },
    ...['Pendidikan', 'Kewirausahaan', 'Kreativitas dan Seni', 'Kominfo', 'Lingkungan Hidup'].map(
      (name) => ({
        title: `Divisi ${name}`,
        members: visibleOfficers.filter((m) => m.divisionName === name),
      })
    ),
  ].filter((g) => g.members.length > 0);

  const renderUnitTab = (unit: OrganizationUnit) => {
    const isSelected = unit.id === activeUnit.id;
    return (
      <button
        key={unit.id}
        type="button"
        role="tab"
        aria-selected={isSelected}
        onClick={() => {
          onSelectUnitId(unit.id);
          setOfficerQuery('');
          setGroupLimits({});
        }}
        className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer hover-btn-glide sm:text-sm ${
          isSelected
            ? 'bg-brand-700 text-white shadow-2xs'
            : 'bg-surface text-ink hover:bg-line/70'
        }`}
      >
        {unit.scope === 'wilayah' ? 'GenBI Maluku (Wilayah)' : unit.campus || unit.name}
      </button>
    );
  };

  return (
    <div>
      {/* 1. HEADER — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand variant="surface" animateOnMount className="py-10 md:py-12 lg:py-14">
        <Breadcrumb items={[{ label: 'Tentang Kami' }]} onNavigate={onNavigate} />
        <PageTitleBlock
          eyebrow="Profil Kelembagaan & Struktur Pengurus"
          title="Tentang GenBI Maluku & Susunan Pengurus"
          description="Mengenal GenBI Maluku, tiga komisariat kampus mitra, dan susunan pengurus periode berjalan."
        />
      </SectionBand>

      {/* 2. SEJARAH & VISI MISI — DESAIN A (Kertas Hangat / bg-paper) */}
      <SectionBand
        variant="paper"
        className="py-12 md:py-14 lg:py-16"
        innerClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 md:gap-7 lg:gap-8 items-start"
      >
        <Card className="lg:col-span-7 p-6 sm:p-7 space-y-4">
          <h2 className="text-2xl font-bold text-brand-700">
            Sejarah & Kedudukan Organisasi
          </h2>
          <p className="text-sm sm:text-base text-ink leading-relaxed">
            Generasi Baru Indonesia (GenBI) dideklarasikan secara nasional pada 11 November 2011 sebagai wadah pembinaan dan pemberdayaan mahasiswa penerima Beasiswa Bank Indonesia. Di Provinsi Maluku, GenBI menghimpun mahasiswa berprestasi lintas disiplin ilmu dari tiga perguruan tinggi mitra di Kota Ambon: <strong>Universitas Pattimura</strong>, <strong>Universitas Kristen Indonesia Maluku (UKIM)</strong>, dan <strong>UIN A. M. Sangadji</strong>.
          </p>
          <p className="text-sm sm:text-base text-ink leading-relaxed">
            Melalui lima divisi fungsional kanonis (Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup), anggota GenBI Maluku merancang dan mengeksekusi program kerja yang berdampak langsung bagi masyarakat kepulauan.
          </p>
          <div className="p-4 rounded-xl bg-surface border border-line text-sm text-ink space-y-1.5">
            <div className="font-bold text-brand-700">
              Catatan Pemisahan Wilayah: GenBI Maluku vs. GenBI Maluku Utara
            </div>
            <p className="leading-relaxed text-ink-muted">
              GenBI Maluku berkedudukan di Kota Ambon di bawah pembinaan Kantor Perwakilan Bank Indonesia Provinsi Maluku. Organisasi, akun publikasi, dan data komisariat pada situs ini terpisah secara tegas dari GenBI Maluku Utara yang berada di bawah binaan KPwBI Provinsi Maluku Utara di Ternate.
            </p>
          </div>
        </Card>

        <div className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-navy-900 text-white space-y-5">
          <h2 className="text-2xl font-bold text-gold-500">Visi & Misi GenBI Maluku</h2>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/75 font-sans">
              Visi
            </h3>
            <p className="text-sm leading-relaxed text-white/95">
              Menjadikan kaum muda kepulauan Maluku sebagai generasi yang kompeten dalam berbagai bidang keilmuan serta dapat membawa perubahan positif dan menjadi inspirasi bagi bangsa dan negara.
            </p>
          </div>
          <div className="space-y-2 pt-3 border-t border-white/15">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/75 font-sans">
              Misi Utama
            </h3>
            <ul className="space-y-2.5 text-sm text-white/90 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                <span>Menggagas berbagai kegiatan pemberdayaan masyarakat untuk Indonesia yang lebih baik (Initiate).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                <span>Menjadi garda terdepan dalam melakukan aksi nyata untuk pembangunan masyarakat kepulauan (Act).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                <span>Peduli dan berkontribusi untuk pemberdayaan masyarakat di bidang pendidikan, ekonomi, seni budaya, dan lingkungan (Share).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                <span>Berbagi inspirasi dan motivasi untuk menjadi energi bagi negeri (Inspire).</span>
              </li>
            </ul>
          </div>
        </div>
      </SectionBand>

      {/* 3. MODEL KEPENGURUSAN DUA TINGKAT — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand
        variant="surface"
        className="py-12 md:py-14 lg:py-16"
        innerClassName="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-1">
              Tata Kelola Organisasi Dua Tingkat
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              Model Kepengurusan Wilayah & Tiga Komisariat Kampus
            </h2>
          </div>
          <a
            href="#pengurus-komisariat"
            className="text-sm font-semibold text-teal-700 hover-link-underline"
          >
            Lihat Daftar Pengurus di Bawah ↓
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-5 rounded-xl bg-brand-700 text-white space-y-2">
            <div className="text-xs uppercase tracking-wider text-gold-100 font-semibold">
              Pembina Utama
            </div>
            <h3 className="text-lg font-bold">KPwBI Provinsi Maluku</h3>
            <p className="text-sm text-white/85 leading-relaxed">
              Membina arah strategis komunitas, literasi kebanksentralan, dan seleksi bantuan pendidikan di Provinsi Maluku.
            </p>
          </div>

          <Card className="p-5 space-y-2">
            <div className="text-xs uppercase tracking-wider text-teal-700 font-semibold">
              Tingkat 1 · Wilayah
            </div>
            <h3 className="text-lg font-bold text-ink">GenBI Maluku (Wilayah)</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Pengurus inti tingkat provinsi dan koordinator wilayah pada lima divisi yang menyinergikan kegiatan lintas kampus.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="text-xs uppercase tracking-wider text-brand-700 font-semibold">
              Tingkat 2 · Komisariat Kampus
            </div>
            <h3 className="text-lg font-bold text-ink">
              Unpatti · UKIM · UIN A. M. Sangadji
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Tiga unit komisariat mandiri di masing-masing kampus mitra dengan pengurus inti dan divisi tingkat kampus.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="text-xs uppercase tracking-wider text-navy-900 font-semibold">
              Lima Divisi Kanonis
            </div>
            <h3 className="text-lg font-bold text-ink">5 Bidang Fungsional</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup.
            </p>
          </Card>
        </div>
      </SectionBand>

      {/* 4. INTEGRATED PENGURUS & KOMISARIAT — DESAIN A (Kertas Hangat / bg-paper) */}
      <SectionBand
        variant="paper"
        id="pengurus-komisariat"
        ariaLabelledBy="pengurus-heading"
        className="py-12 md:py-14 lg:py-16 scroll-mt-24"
        innerClassName="space-y-6"
      >
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Struktur Pengurus Periode 2026–2027
          </div>
          <h2 id="pengurus-heading" className="text-2xl sm:text-3xl font-bold text-ink">
            Susunan Pengurus Wilayah & Tiga Komisariat Kampus
          </h2>
        </div>

        {/* Filter dua baris: baris 1 Wilayah, baris 2 Komisariat + search bar. */}
        <div className="space-y-2">
          <div
            role="tablist"
            aria-label="Pilih unit wilayah"
            className="flex flex-wrap items-center gap-2"
          >
            {orgUnits.filter((u) => u.scope === 'wilayah').map(renderUnitTab)}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Pilih komisariat"
              className="flex flex-wrap items-center gap-2"
            >
              {orgUnits.filter((u) => u.scope === 'komisariat').map(renderUnitTab)}
            </div>
            <div className="relative w-full sm:ml-auto sm:w-72">
              <label htmlFor="about-member-search" className="sr-only">
                Cari pengurus pada unit ini
              </label>
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="about-member-search"
                type="search"
                value={officerQuery}
                onChange={(e) => {
                  setOfficerQuery(e.target.value);
                  setGroupLimits({});
                }}
                placeholder="Cari nama, jabatan, divisi..."
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-white border border-line text-sm text-ink focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>
        </div>

        {/* Selected Unit Information Header + Officers Grid with Smooth Editorial Switch */}
        <FadeInUp key={activeUnit.id} animateOnMount yOffset={10} className="space-y-6">
          <div className="rounded-xl bg-navy-900 p-5 text-white sm:p-6">
            <h3 className="text-xl font-bold sm:text-2xl">{activeUnit.name}</h3>
          </div>

          {/* Officers Cards Grid */}
          {!activeUnit.structureReady || visibleOfficers.length === 0 ? (
            <Card className="p-12 text-center space-y-3">
              <Building2 className="w-8 h-8 text-brand-700 mx-auto" />
              <h4 className="text-lg font-bold text-ink">Struktur akan diperbarui</h4>
              {officerQuery && (
                <Button variant="ghost" onClick={() => setOfficerQuery('')}>
                  Tampilkan Semua Pengurus Unit Ini
                </Button>
              )}
            </Card>
          ) : (
            <>
            <div className="space-y-8">
              {officerGroups.map((group) => {
                const limit =
                  groupLimits[group.title] ??
                  (group.title === 'Pengurus Inti' ? group.members.length : 6);
                const shownMembers = group.members.slice(0, limit);
                return (
                  <section key={group.title} aria-label={group.title}>
                    <h4 className="mb-3 text-base font-bold text-ink">
                      {group.title}{' '}
                      <span className="text-sm font-semibold text-ink-muted">
                        ({group.members.length} anggota)
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 md:gap-6">
                      {shownMembers.map((mem) => {
                        const unitBadgeLabel =
                          mem.scope === 'wilayah'
                            ? `Wilayah · ${
                                mem.divisionName === 'Pengurus Inti'
                                  ? 'Pengurus Inti'
                                  : `Divisi ${mem.divisionName}`
                              } · ${mem.period}`
                            : `${mem.unitName} · ${mem.period}`;

                        return (
                          <Card
                            key={mem.id}
                            className="p-6 flex flex-col justify-between space-y-4 hover-card-lift"
                          >
                            <div className="space-y-3">
                              <div className="text-xs font-semibold text-brand-700">
                                {unitBadgeLabel}
                              </div>
                              <div className="flex items-center gap-4">
                                <OfficerAvatar member={mem} size="lg" />
                                <div>
                                  <h4 className="text-lg font-bold leading-snug text-ink">
                                    {mem.name}
                                  </h4>
                                  <p className="text-sm font-semibold text-teal-700">
                                    {mem.role}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
                              <span className="inline-flex items-center gap-1">
                                <GraduationCap className="w-4 h-4 shrink-0 text-brand-700" />{' '}
                                {mem.major}
                              </span>
                              {mem.divisionName && <BadgeKategori category={mem.divisionName} />}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                    {group.members.length > limit && (
                      <div className="mt-4 text-center">
                        <Button
                          variant="primary"
                          onClick={() =>
                            setGroupLimits((prev) => ({
                              ...prev,
                              [group.title]: (prev[group.title] ?? 6) + 6,
                            }))
                          }
                        >
                          Tampilkan {Math.min(6, group.members.length - limit)} Anggota Lagi (
                          {group.members.length - limit} tersisa)
                        </Button>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            </>
          )}
        </FadeInUp>
      </SectionBand>

      {/* 5. POJOK EDUKASI / BI CORNER — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand
        variant="surface"
        className="py-12 md:py-14 lg:py-16"
        innerClassName="space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-700 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> Pojok Edukasi & Literasi BI Corner
            </div>
            <h2 className="text-2xl font-bold text-ink">
              Materi Edukasi Publik Kebanksentralan
            </h2>
          </div>
          <AppLink
            to="/program"
            onNavigate={onNavigate}
            className="text-sm font-semibold text-teal-700 hover-link-underline"
          >
            Lihat Program Divisi Pendidikan →
          </AppLink>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <Card className="p-5 sm:p-6 space-y-2">
            <h3 className="text-base font-bold text-brand-700">
              Cinta, Bangga, Paham (CBP) Rupiah
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Mengenali ciri keaslian Rupiah (3D: Dilihat, Diraba, Diterawang), merawat uang kertas (5J), dan menggunakan Rupiah secara bijak sebagai simbol kedaulatan negara.
            </p>
          </Card>
          <Card className="p-5 sm:p-6 space-y-2">
            <h3 className="text-base font-bold text-brand-700">
              Transaksi Digital QRIS (CEPATMU)
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Standar kode QR nasional untuk pembayaran non-tunai yang Cepat, Mudah, Murah, Aman, dan Handal bagi masyarakat maupun pelaku UMKM Maluku.
            </p>
          </Card>
          <Card className="md:col-span-2 lg:col-span-1 p-5 sm:p-6 space-y-2">
            <h3 className="text-base font-bold text-brand-700">
              Pemanfaatan BI Corner Kampus
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              Fasilitas sudut baca dan referensi literatur ekonomi, moneter, serta bisnis yang tersedia di perpustakaan kampus mitra di Kota Ambon.
            </p>
          </Card>
        </div>
      </SectionBand>
    </div>
  );
};

// ============================================================================
// PAGE 3: PROGRAM KERJA (Filter per 5 Divisi Kanonis + Tema Tambahan per PRD v1.2)
// ============================================================================
export const ProgramPage: React.FC<{
  programs: ProgramItem[];
  divisions: DivisionItem[];
  selectedDivision: string;
  onSelectDivision: (divName: string) => void;
  onNavigate: (path: string) => void;
}> = ({ programs, divisions, selectedDivision, onSelectDivision, onNavigate }) => {
  const filterOptions: ('Semua' | CanonicalDivisionName)[] = [
    'Semua',
    ...divisions.map((d) => d.name),
  ];

  const activePrograms = filterProgramsByDivision(programs, selectedDivision);

  return (
    <div>
      {/* 1. HEADER & FILTER BAR — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand variant="surface" animateOnMount className="py-10 md:py-12 lg:py-14">
        <Breadcrumb items={[{ label: 'Program Kerja' }]} onNavigate={onNavigate} />
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <PageTitleBlock
            eyebrow="Fokus Pengabdian Masyarakat"
            title="Program Kerja Lima Divisi GenBI Maluku"
            description="Saring berdasarkan divisi untuk melihat program yang sedang berjalan."
          />

          {/* 5 Canonical Divisions Filter Bar */}
          <div
            role="group"
            aria-label="Filter divisi program kerja"
            className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white border border-line"
          >
            {filterOptions.map((divName) => {
              const active = selectedDivision === divName;
              return (
                <button
                  key={divName}
                  type="button"
                  onClick={() => onSelectDivision(divName)}
                  className={`inline-flex min-h-11 items-center px-3.5 py-2 rounded-lg text-xs font-semibold hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-brand-700 text-white shadow-2xs'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  {divName === 'Semua' ? 'Semua Divisi (5)' : divName}
                </button>
              );
            })}
          </div>
        </div>
      </SectionBand>

      {/* 2. PROGRAM CARDS GRID — DESAIN A (Kertas Hangat / bg-paper) */}
      <SectionBand variant="paper" className="py-10 sm:py-12 md:py-14 lg:py-16">
        <FadeInUp key={selectedDivision} animateOnMount yOffset={10}>
          {activePrograms.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <p className="text-base font-semibold text-ink">
                Belum ada program kerja terbit pada divisi ini.
              </p>
              <Button variant="primary" onClick={() => onSelectDivision('Semua')}>
                Tampilkan Semua Divisi
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
              {activePrograms.map((prog) => (
                <Card
                  key={prog.id}
                  className="p-6 flex flex-col justify-between space-y-5 shadow-2xs hover-card-lift"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <BadgeKategori category={prog.divisionName} />
                      <span className="text-xs font-medium text-ink-muted">
                        {prog.impactPeriod}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-brand-700">{prog.title}</h2>
                    <p className="text-sm text-ink leading-relaxed">{prog.summary}</p>

                    {prog.additionalThemes.length > 0 && (
                      <div className="text-xs text-ink-muted">
                        <span className="font-semibold text-ink">Tema Tambahan:</span>{' '}
                        {prog.additionalThemes.join(' · ')}
                      </div>
                    )}

                    <div className="p-3.5 rounded-lg bg-paper border border-line text-sm space-y-1">
                      <div className="text-xs font-semibold text-ink">Tujuan Program:</div>
                      <p className="text-ink-muted text-xs sm:text-sm leading-relaxed">
                        {prog.objective}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="text-ink-muted block">Indikator Pelaksanaan:</span>
                      <span className="font-bold text-teal-700">
                        {prog.verifiedImpact ? prog.impactMetric : 'Data menyusul'}
                      </span>
                    </div>
                    <div className="text-ink-muted sm:text-right">
                      <span className="block">Unit Pelaksana:</span>
                      <span className="font-semibold text-ink">{prog.executingUnit}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </FadeInUp>
      </SectionBand>
    </div>
  );
};

// ============================================================================
// PAGE 4: BERITA & KEGIATAN (Tab Berita & Tab Kegiatan + URL Detail /berita/:slug)
// ============================================================================
export const NewsPage: React.FC<{
  posts: PostItem[];
  events: EventItem[];
  articleSlug: string | null;
  referenceDate: string;
  onNavigate: (path: string) => void;
}> = ({ posts, events, articleSlug, referenceDate, onNavigate }) => {
  const [activeMainTab, setActiveMainTab] = useState<'berita' | 'kegiatan'>('berita');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const filteredPosts = getPublicPosts(posts, {
    category: categoryFilter,
    searchQuery,
  });

  const publicEvents = getPublicEvents(events);

  const itemsPerPage = 4;
  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / itemsPerPage));
  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // If URL is /berita/:slug, lookup Published article by slug
  if (articleSlug) {
    const selectedArticle = posts.find(
      (p) => p.slug === articleSlug && p.status === 'Published'
    );

    if (!selectedArticle) {
      return (
        <SectionBand
          variant="paper"
          animateOnMount
          className="py-16 lg:py-24"
          innerClassName="max-w-3xl text-center space-y-4"
        >
          <h1 className="text-2xl font-bold text-ink">
            Artikel Tidak Ditemukan atau Tidak Layak Tayang
          </h1>
          <p className="text-sm text-ink-muted">
            Artikel yang Anda cari mungkin masih berstatus Draf, telah diarsipkan, atau tautan tidak sesuai.
          </p>
          <AppLink
            to="/berita"
            onNavigate={onNavigate}
            className="inline-flex min-h-11 items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-700 text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Berita & Kegiatan
          </AppLink>
        </SectionBand>
      );
    }

    const relatedPosts = getPublicPosts(posts)
      .filter((p) => p.id !== selectedArticle.id)
      .slice(0, 2);

    return (
      <div>
        {/* 1. DETAIL HEADER — DESAIN B (Krem Lembut / bg-surface) */}
        <SectionBand
          variant="surface"
          animateOnMount
          className="py-10 md:py-12"
          innerClassName="max-w-4xl space-y-5"
        >
          <Breadcrumb
            items={[
              { label: 'Berita & Kegiatan', to: '/berita' },
              { label: selectedArticle.title },
            ]}
            onNavigate={onNavigate}
          />

          <AppLink
            to="/berita"
            onNavigate={onNavigate}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700 hover-link-underline"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Berita & Kegiatan
          </AppLink>

          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <BadgeKategori category={selectedArticle.category} />
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-4 h-4" />{' '}
                {formatIndonesianDate(selectedArticle.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <User className="w-4 h-4" /> {selectedArticle.author} (
                {selectedArticle.authorRole})
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-4 h-4" /> {selectedArticle.readTimeMinutes} menit baca
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-[1.15] tracking-tight text-ink text-balance">
              {selectedArticle.title}
            </h1>
          </div>
        </SectionBand>

        {/* 2. ARTICLE BODY — DESAIN A (Kertas Hangat / bg-paper) */}
        <SectionBand
          variant="paper"
          className="py-10 sm:py-12 md:py-14 lg:py-16"
          innerClassName="max-w-4xl"
        >
          <article className="bg-white rounded-2xl border border-line overflow-hidden">
            <ThematicVisualCard
              theme={selectedArticle.imageTheme}
              imageUrl={selectedArticle.imageUrl}
              alt={selectedArticle.imageCaption || selectedArticle.title}
              loading="eager"
              className="h-56 sm:h-72 md:h-80"
              caption={selectedArticle.imageCaption}
            />

            <div className="p-6 sm:p-8 md:p-10 space-y-6">
              <p className="text-base font-medium text-ink-muted leading-relaxed border-b border-line pb-6">
                {selectedArticle.summary}
              </p>

              <div className="space-y-4 text-base text-ink leading-relaxed">
                {selectedArticle.content.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-6 border-t border-line flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="text-xs text-ink-muted">
                  Unit Penerbit: <strong className="text-ink">{selectedArticle.unitLabel}</strong>
                </div>
                <ArticleShareBar
                  title={selectedArticle.title}
                  slug={selectedArticle.slug}
                />
              </div>
            </div>
          </article>
        </SectionBand>

        {/* 3. RELATED ARTICLES — DESAIN B (Krem Lembut / bg-surface) */}
        {relatedPosts.length > 0 && (
          <SectionBand
            variant="surface"
            className="py-12 lg:py-16"
            innerClassName="max-w-4xl space-y-5"
          >
            <h2 className="text-xl font-bold text-ink">Berita Terkait Lainnya</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {relatedPosts.map((rel) => (
                <Card key={rel.id} className="group overflow-hidden flex items-stretch shadow-2xs hover-card-lift">
                  <div className="w-28 shrink-0 bg-surface overflow-hidden">
                    <div className="w-full h-full hover-media-zoom">
                      <LazyImage
                        src={getPostImageUrl(rel)}
                        blurDataUrl={getThemeBlurDataUrl(rel.imageTheme)}
                        alt={rel.imageCaption || rel.title}
                        loading="lazy"
                        decoding="async"
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <BadgeKategori category={rel.category} />
                    <h3 className="text-base font-bold text-brand-700 leading-snug">
                      <AppLink
                        to={`/berita/${rel.slug}`}
                        onNavigate={onNavigate}
                        className="hover-link-underline"
                      >
                        {rel.title}
                      </AppLink>
                    </h3>
                    <p className="text-xs text-ink-muted line-clamp-2">{rel.summary}</p>
                  </div>
                </Card>
              ))}
            </div>
          </SectionBand>
        )}
      </div>
    );
  }

  // Listing View (Tabs: Berita | Kegiatan per PRD v1.2 Section 5)
  const categories: ('Semua' | CategoryBadge)[] = [
    'Semua',
    'Pendidikan',
    'Kewirausahaan',
    'Kreativitas dan Seni',
    'Kominfo',
    'Lingkungan Hidup',
    'Pengumuman',
  ];

  return (
    <div>
      {/* 1. HEADER, TABS & FILTER BAR — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand
        variant="surface"
        animateOnMount
        className="py-10 md:py-12"
        innerClassName="space-y-6"
      >
        <div>
          <Breadcrumb items={[{ label: 'Berita & Kegiatan' }]} onNavigate={onNavigate} />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <PageTitleBlock
              eyebrow="Publikasi & Kalender Agenda"
              title="Berita & Kegiatan GenBI Maluku"
              description="Berita terbit dan agenda kegiatan yang dapat dicari berdasarkan kategori."
            />

            {/* Primary Tab Switcher: Berita vs Kegiatan (PRD Section 5) */}
            <div
              role="tablist"
              aria-label="Pilih Berita atau Kegiatan"
              className="flex items-center gap-2 p-1.5 rounded-xl bg-white border border-line self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMainTab === 'berita'}
                onClick={() => setActiveMainTab('berita')}
                className={`inline-flex min-h-11 items-center px-5 py-2 rounded-lg text-sm font-semibold hover-btn-glide cursor-pointer ${
                  activeMainTab === 'berita'
                    ? 'bg-brand-700 text-white shadow-2xs'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                Berita ({filteredPosts.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMainTab === 'kegiatan'}
                onClick={() => setActiveMainTab('kegiatan')}
                className={`inline-flex min-h-11 items-center px-5 py-2 rounded-lg text-sm font-semibold hover-btn-glide cursor-pointer ${
                  activeMainTab === 'kegiatan'
                    ? 'bg-brand-700 text-white shadow-2xs'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                Agenda Kegiatan ({publicEvents.length})
              </button>
            </div>
          </div>
        </div>

        {activeMainTab === 'berita' && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-white border border-line">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex min-h-11 items-center px-3.5 py-1.5 rounded-lg text-xs font-semibold hover-btn-glide cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-brand-700 text-white'
                      : 'bg-surface text-ink hover:bg-line'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <label htmlFor="news-search-input" className="sr-only">
                Cari berita GenBI Maluku
              </label>
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="news-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari judul, QRIS, komisariat..."
                className="w-full min-h-11 pl-9 pr-3 py-2 rounded-lg bg-paper border border-line text-sm text-ink focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>
        )}
      </SectionBand>

      {/* 2. LISTING CONTENT — DESAIN A (Kertas Hangat / bg-paper) */}
      <SectionBand
        variant="paper"
        className="py-10 sm:py-12 md:py-14 lg:py-16"
        innerClassName="space-y-8"
      >
        <FadeInUp
          key={`${activeMainTab}-${categoryFilter}-${currentPage}`}
          animateOnMount
          yOffset={10}
          className="space-y-8"
        >
        {activeMainTab === 'berita' ? (
          <>
            {/* Article Cards */}
          {paginatedPosts.length === 0 ? (
            <Card className="p-12 text-center space-y-3">
              <p className="text-base font-semibold text-ink">
                Tidak ada artikel berita yang cocok dengan filter pencarian Anda.
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  setCategoryFilter('Semua');
                  setSearchQuery('');
                }}
              >
                Reset Filter Pencarian
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {paginatedPosts.map((post) => (
                <Card
                  key={post.id}
                  as="article"
                  className="group overflow-hidden flex flex-col justify-between shadow-2xs hover-card-lift"
                >
                  <div>
                    <ThematicVisualCard
                      theme={post.imageTheme}
                      imageUrl={post.imageUrl}
                      alt={post.imageCaption || post.title}
                      loading="lazy"
                      className="h-52"
                      caption={`${post.unitLabel} · ${formatIndonesianDate(
                        post.publishedAt
                      )}`}
                    />
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <BadgeKategori category={post.category} />
                        <span className="text-xs text-ink-muted">
                          {post.readTimeMinutes} menit baca
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-brand-700 leading-snug">
                        <AppLink
                          to={`/berita/${post.slug}`}
                          onNavigate={onNavigate}
                          className="hover-link-underline"
                        >
                          {post.title}
                        </AppLink>
                      </h2>
                      <p className="text-sm text-ink leading-relaxed">{post.summary}</p>
                    </div>
                  </div>

                  <ArticleCardShareFooter
                    title={post.title}
                    slug={post.slug}
                    author={post.author}
                    readMoreAction={
                      <AppLink
                        to={`/berita/${post.slug}`}
                        onNavigate={onNavigate}
                        ariaLabel={`Baca selengkapnya: ${post.title}`}
                        className="text-sm font-semibold text-teal-700 hover-link-underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        Baca selengkapnya →
                      </AppLink>
                    }
                  />
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-sm text-ink-muted">
              Menampilkan {paginatedPosts.length} dari {filteredPosts.length} berita terbit
            </div>
            <div
              className="flex items-center gap-1.5"
              role="navigation"
              aria-label="Pagination Berita"
            >
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  aria-current={currentPage === pageNum ? 'page' : undefined}
                  className={`w-9 h-9 rounded-lg text-sm font-semibold cursor-pointer hover-btn-glide ${
                    currentPage === pageNum
                      ? 'bg-brand-700 text-white'
                      : 'bg-surface text-ink hover:bg-line'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* TAB KEGIATAN (Kalender / List Agenda Mendatang & Selesai) */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {publicEvents.map((evt) => {
              const isPast = evt.endDate < referenceDate;
              return (
                <Card key={evt.id} className="p-6 flex flex-col justify-between space-y-4 shadow-2xs hover-card-lift">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <BadgeKategori category={evt.divisionName} />
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          isPast
                            ? 'bg-surface text-ink-muted'
                            : 'bg-success-100 text-success'
                        }`}
                      >
                        {isPast ? 'Kegiatan Selesai' : 'Agenda Mendatang'}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-ink">{evt.title}</h2>
                    <div className="text-sm text-ink-muted space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-brand-700 shrink-0" />
                        <span>
                          {formatIndonesianDate(evt.date)} · {evt.timeRange}
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                        <span>{evt.location}</span>
                      </div>
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{evt.summary}</p>
                  </div>

                  <div className="pt-4 border-t border-line flex items-center justify-between text-sm">
                    <span className="text-xs text-ink-muted">
                      Penyelenggara: <strong>{evt.organizerUnit}</strong>
                    </span>
                    {isPast ? (
                      <AppLink
                        to="/galeri"
                        onNavigate={onNavigate}
                        className="font-semibold text-teal-700 hover-link-underline"
                      >
                        Lihat Dokumentasi →
                      </AppLink>
                    ) : (
                      <AppLink
                        to={evt.registrationUrl}
                        onNavigate={onNavigate}
                        className="font-semibold text-teal-700 hover-link-underline"
                      >
                        Informasi Kegiatan →
                      </AppLink>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
        </FadeInUp>
      </SectionBand>
    </div>
  );
};

// ============================================================================
// PAGE 5: GALERI (Foto & video kegiatan dengan tampilan lightbox)
// ============================================================================
export const GalleryPage: React.FC<{
  galleryAlbums: GalleryAlbum[];
  onNavigate: (path: string) => void;
}> = ({ galleryAlbums, onNavigate }) => {
  const [mediaFilter, setMediaFilter] = useState<'Semua' | 'Photo' | 'Video'>('Semua');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [activeLightboxId, setActiveLightboxId] = useState<string | null>(null);

  const categories = getGalleryCategories(galleryAlbums);

  const filteredAlbums = filterGalleryAlbums(galleryAlbums, {
    mediaType: mediaFilter,
    category: categoryFilter,
  });

  const allInCategoryCount = filterGalleryAlbums(galleryAlbums, {
    category: categoryFilter,
  }).length;
  const photoInCategoryCount = filterGalleryAlbums(galleryAlbums, {
    mediaType: 'Photo',
    category: categoryFilter,
  }).length;
  const videoInCategoryCount = filterGalleryAlbums(galleryAlbums, {
    mediaType: 'Video',
    category: categoryFilter,
  }).length;

  const filterTabs: Array<{
    key: 'Semua' | 'Photo' | 'Video';
    label: string;
    count: number;
  }> = [
    { key: 'Semua', label: 'Semua Media', count: allInCategoryCount },
    { key: 'Photo', label: 'Foto', count: photoInCategoryCount },
    { key: 'Video', label: 'Video', count: videoInCategoryCount },
  ];

  const hasActiveFilters = mediaFilter !== 'Semua' || categoryFilter !== 'Semua';

  const resetAllFilters = () => {
    setMediaFilter('Semua');
    setCategoryFilter('Semua');
    setActiveLightboxId(null);
  };

  return (
    <div>
      {/* 1. HEADER, MEDIA FILTER & CATEGORY FILTER — DESAIN B (Krem Lembut / bg-surface) */}
      <SectionBand variant="surface" animateOnMount className="py-10 md:py-12 lg:py-14">
        <Breadcrumb items={[{ label: 'Galeri' }]} onNavigate={onNavigate} />
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <PageTitleBlock
            eyebrow="Arsip Visual Lima Divisi"
            title="Galeri Foto & Video Kegiatan GenBI Maluku"
            description="Arsip kegiatan lima divisi dan ketiga komisariat kampus mitra."
          />

          <div
            role="group"
            aria-label="Filter tipe media galeri"
            className="flex items-center gap-1.5 p-1.5 rounded-xl bg-white border border-line self-start md:self-auto shrink-0"
          >
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={mediaFilter === tab.key}
                onClick={() => {
                  setMediaFilter(tab.key);
                  setActiveLightboxId(null);
                }}
                className={`inline-flex min-h-11 items-center px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover-btn-glide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 ${
                  mediaFilter === tab.key
                    ? 'bg-brand-700 text-white shadow-2xs'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`ml-1.5 tabular-nums ${
                    mediaFilter === tab.key ? 'text-white/80' : 'text-ink-muted'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Toolbar */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-line">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori galeri">
            <span className="text-xs font-semibold text-ink-muted mr-1 whitespace-nowrap">
              Kategori:
            </span>
            {categories.map((cat) => {
              const count = filterGalleryAlbums(galleryAlbums, {
                mediaType: mediaFilter,
                category: cat,
              }).length;
              const isActive = categoryFilter === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setCategoryFilter(cat);
                    setActiveLightboxId(null);
                  }}
                  className={`inline-flex min-h-11 items-center px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover-btn-glide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 ${
                    isActive
                      ? 'bg-brand-700 text-white shadow-2xs'
                      : 'bg-surface text-ink hover:bg-line/70'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`ml-1.5 tabular-nums ${
                      isActive ? 'text-white/80' : 'text-ink-muted'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="self-start sm:self-auto text-xs font-semibold text-brand-700 hover-link-underline whitespace-nowrap shrink-0 px-1 py-1 cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      </SectionBand>

      {/* 2. DYNAMIC RESPONSIVE BENTO GALLERY GRID — DESAIN A (Kertas Hangat / bg-paper) */}
      <SectionBand variant="paper" className="py-10 sm:py-12 md:py-14 lg:py-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            Menampilkan <strong className="text-ink tabular-nums">{filteredAlbums.length}</strong> album kegiatan
            {categoryFilter !== 'Semua' ? ` · Kategori ${categoryFilter}` : ' · Seluruh Kategori'}
            {mediaFilter !== 'Semua' ? ` · ${mediaFilter === 'Photo' ? 'Foto' : 'Video'}` : ''}
          </span>
          <span>Klik album kegiatan untuk menelusuri seluruh foto & video</span>
        </div>

        <FadeInUp key={`${mediaFilter}-${categoryFilter}`} animateOnMount yOffset={10}>
          <GalleryAlbumGrid
            albums={filteredAlbums}
            onSelectAlbum={(album) => setActiveLightboxId(album.id)}
            onResetFilters={hasActiveFilters ? resetAllFilters : undefined}
          />
        </FadeInUp>

        <GalleryAlbumLightbox
          albums={filteredAlbums}
          activeAlbumId={activeLightboxId}
          onSelectAlbumId={setActiveLightboxId}
        />
      </SectionBand>
    </div>
  );
};

