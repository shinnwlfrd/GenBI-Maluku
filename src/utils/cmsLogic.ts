import {
  PostItem,
  ProgramItem,
  EventItem,
  GalleryItem,
  GalleryAlbum,
  MemberOfficer,
  ScholarshipAnnouncement,
  ContactSubmission,
  AuditLogEntry,
  ImpactStat,
  AdminRole,
  DivisionItem,
  OrganizationUnit,
  PartnerItem,
  CanonicalDivisionName,
  NewsletterSubscriber,
  NewsletterSubscriberStatus,
  VisualTheme,
} from '../types';

/**
 * Pure business logic for GenBI Maluku single-source-of-truth synchronization,
 * role permissions, form validation, human-readable Indonesian dates,
 * 5 canonical divisions, and strict 2-tier organization filtering (PRD v1.2).
 */

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatIndonesianDate(isoDateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDateStr.trim());
  if (!match) return isoDateStr;
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return isoDateStr;
  return `${day} ${INDONESIAN_MONTHS[monthIdx]} ${year}`;
}

export function validateEmailFormat(email: string): { valid: boolean; error?: string } {
  const trimmed = email.trim();
  if (!trimmed) {
    return { valid: false, error: 'Alamat email wajib diisi' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Format alamat email tidak valid' };
  }
  return { valid: true };
}

export function validateContactInput(input: {
  senderName: string;
  email: string;
  subject: string;
  message: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.senderName.trim() || input.senderName.trim().length < 3) {
    errors.senderName = 'Nama lengkap minimal 3 karakter';
  }
  const emailCheck = validateEmailFormat(input.email);
  if (!emailCheck.valid) {
    errors.email = emailCheck.error || 'Format alamat email tidak valid';
  }
  if (!input.subject.trim() || input.subject.trim().length < 4) {
    errors.subject = 'Subjek pesan minimal 4 karakter';
  }
  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Isi pesan minimal 10 karakter';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getPublicPosts(
  posts: PostItem[],
  options?: { category?: string; searchQuery?: string }
): PostItem[] {
  return posts
    .filter((post) => post.status === 'Published')
    .filter((post) => {
      if (options?.category && options.category !== 'Semua') {
        return post.category === options.category;
      }
      return true;
    })
    .filter((post) => {
      if (options?.searchQuery && options.searchQuery.trim() !== '') {
        const q = options.searchQuery.toLowerCase();
        return (
          post.title.toLowerCase().includes(q) ||
          post.summary.toLowerCase().includes(q) ||
          post.author.toLowerCase().includes(q) ||
          post.unitLabel.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getPublicEvents(
  events: EventItem[],
  options?: { referenceDate?: string; onlyUpcoming?: boolean; divisionName?: string }
): EventItem[] {
  return events
    .filter((e) => e.status === 'Published')
    .filter((e) => {
      if (options?.onlyUpcoming && options?.referenceDate) {
        return e.endDate >= options.referenceDate;
      }
      return true;
    })
    .filter((e) => {
      if (options?.divisionName && options.divisionName !== 'Semua') {
        return e.divisionName === options.divisionName;
      }
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function filterProgramsByDivision(
  programs: ProgramItem[],
  divisionName: string
): ProgramItem[] {
  return programs
    .filter((p) => p.status === 'Active')
    .filter((p) => (divisionName === 'Semua' ? true : p.divisionName === divisionName));
}

export function isScholarshipOpen(
  scholarship: ScholarshipAnnouncement,
  referenceDateStr: string
): boolean {
  if (scholarship.status !== 'Published') return false;
  return referenceDateStr >= scholarship.startsAt && referenceDateStr <= scholarship.endsAt;
}

export function canRolePublish(role: AdminRole): boolean {
  return role === 'Super Admin' || role === 'Admin Konten' || role === 'Editor';
}

export function canRoleManageDivisions(role: AdminRole): boolean {
  return role === 'Super Admin';
}

export function canDeleteMediaItem(
  media: GalleryAlbum,
  posts: PostItem[]
): { allowed: boolean; reason?: string } {
  if (media.usedByPostSlug) {
    const linkedPost = posts.find((p) => p.slug === media.usedByPostSlug);
    if (linkedPost) {
      return {
        allowed: false,
        reason: `Album media masih digunakan oleh artikel "${linkedPost.title}". Lepaskan relasi terlebih dahulu.`,
      };
    }
  }
  return { allowed: true };
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * PRD v1.2 Section 6 & 8.4:
 * Strictly separates GenBI Maluku (Wilayah) officers from individual Komisariat officers.
 * Never mixes regional officers and campus commissariat officers in a single flat list.
 */
export function filterOfficersByUnit(
  members: MemberOfficer[],
  unitId: string,
  searchQuery = ''
): MemberOfficer[] {
  return members
    .filter((m) => m.photoConsent)
    .filter((m) => m.unitId === unitId)
    .filter((m) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        (m.divisionName && m.divisionName.toLowerCase().includes(q)) ||
        m.major.toLowerCase().includes(q)
      );
    });
}

// ============================================================================
// FIVE CANONICAL DIVISIONS MASTER DATA (PRD v1.2 Section 4, 5, 9)
// ============================================================================

export const INITIAL_DIVISIONS: DivisionItem[] = [
  {
    id: 'div-pendidikan',
    code: 'EDU',
    name: 'Pendidikan',
    order: 1,
    summary:
      'Pengembangan literasi keuangan, edukasi Cinta Bangga Paham (CBP) Rupiah, pengelolaan BI Corner kampus, dan kelas inspirasi sekolah pesisir.',
    active: true,
  },
  {
    id: 'div-kewirausahaan',
    code: 'ENT',
    name: 'Kewirausahaan',
    order: 2,
    summary:
      'Inkubasi wirausaha muda mahasiswa, pendampingan digitalisasi pembayaran QRIS, dan peningkatan kapasitas UMKM pangan serta kriya lokal Maluku.',
    active: true,
  },
  {
    id: 'div-kreativitas',
    code: 'ART',
    name: 'Kreativitas dan Seni',
    order: 3,
    summary:
      'Pelestarian seni budaya kepulauan Maluku, pementasan musik dan tari daerah dalam kampanye kebanksentralan, serta pengembangan bakat kreatif anggota.',
    active: true,
  },
  {
    id: 'div-kominfo',
    code: 'COM',
    name: 'Kominfo',
    order: 4,
    summary:
      'Pengelolaan kanal informasi resmi, produksi konten edukasi digital kebijakan Bank Indonesia, dokumentasi kegiatan, dan hubungan media.',
    active: true,
  },
  {
    id: 'div-lingkungan',
    code: 'ENV',
    name: 'Lingkungan Hidup',
    order: 5,
    summary:
      'Aksi konservasi ekosistem bakau (mangrove) Teluk Ambon, kampanye pesisir bersih, pengelolaan bank sampah komunitas, dan ekonomi hijau kepulauan.',
    active: true,
  },
];

// ============================================================================
// TWO-TIER ORGANIZATION UNITS (WILAYAH & 3 KOMISARIAT KAMPUS TERKINI)
// ============================================================================

export const INITIAL_ORG_UNITS: OrganizationUnit[] = [
  {
    id: 'unit-wilayah',
    scope: 'wilayah',
    name: 'GenBI Maluku (Wilayah)',
    description:
      'Mengoordinasikan arah program strategis tingkat provinsi serta menyinergikan lima divisi fungsional lintas tiga komisariat kampus mitra di Maluku.',
    parentUnitId: null,
    campus: null,
    period: '2026–2027',
    jargon: 'Beta Bisa, Ale Bisa, Katong Bisa',
    publicContactHandle: 'Menunggu verifikasi pengurus wilayah',
    verifiedHandleUrl: null,
    socialChannels: [
      {
        platform: 'Gmail',
        handle: 'genbimaluku.wilayah@gmail.com',
        url: 'mailto:genbimaluku.wilayah@gmail.com',
      },
      { platform: 'Instagram', handle: 'Menunggu verifikasi tautan', url: null },
      { platform: 'YouTube', handle: 'Menunggu verifikasi tautan', url: null },
    ],
    active: true,
    structureReady: true,
  },
  {
    id: 'unit-unpatti',
    scope: 'komisariat',
    name: 'Komisariat Universitas Pattimura',
    description:
      'Menghimpun dan menggerakkan mahasiswa penerima Bantuan Pendidikan Bank Indonesia di Universitas Pattimura melalui eksekusi program lima divisi.',
    parentUnitId: 'unit-wilayah',
    campus: 'Universitas Pattimura',
    period: '2026–2027',
    jargon: 'Hotumese',
    publicContactHandle: 'Menunggu verifikasi komisariat Unpatti',
    verifiedHandleUrl: null,
    socialChannels: [
      {
        platform: 'Gmail',
        handle: 'genbimaluku.unpatti@gmail.com',
        url: 'mailto:genbimaluku.unpatti@gmail.com',
      },
      { platform: 'Instagram', handle: 'Menunggu verifikasi tautan', url: null },
      { platform: 'YouTube', handle: 'Menunggu verifikasi tautan', url: null },
    ],
    active: true,
    structureReady: true,
  },
  {
    id: 'unit-ukim',
    scope: 'komisariat',
    name: 'Komisariat UKIM',
    description:
      'Wadah pengabdian masyarakat, literasi ekonomi, dan kepemimpinan mahasiswa penerima Bantuan Pendidikan Bank Indonesia di kampus UKIM Ambon.',
    parentUnitId: 'unit-wilayah',
    campus: 'UKIM',
    period: '2026–2027',
    jargon: 'Katong Orang Basudara',
    publicContactHandle: 'Menunggu verifikasi komisariat UKIM',
    verifiedHandleUrl: null,
    socialChannels: [
      {
        platform: 'Gmail',
        handle: 'genbimaluku.ukim@gmail.com',
        url: 'mailto:genbimaluku.ukim@gmail.com',
      },
      { platform: 'Instagram', handle: 'Menunggu verifikasi tautan', url: null },
      { platform: 'YouTube', handle: 'Menunggu verifikasi tautan', url: null },
    ],
    active: true,
    structureReady: true,
  },
  {
    id: 'unit-uin',
    scope: 'komisariat',
    name: 'Komisariat UIN A. M. Sangadji',
    description:
      'Menggerakkan program kerja mandiri lima divisi serta pengabdian kampus mahasiswa penerima Bantuan Pendidikan Bank Indonesia di UIN A. M. Sangadji.',
    parentUnitId: 'unit-wilayah',
    campus: 'UIN A. M. Sangadji',
    period: '2026–2027',
    publicContactHandle: 'Menunggu verifikasi komisariat UIN A. M. Sangadji',
    verifiedHandleUrl: null,
    socialChannels: [
      {
        platform: 'Gmail',
        handle: 'genbimaluku.uinams@gmail.com',
        url: 'mailto:genbimaluku.uinams@gmail.com',
      },
      { platform: 'Instagram', handle: 'Menunggu verifikasi tautan', url: null },
      { platform: 'YouTube', handle: 'Menunggu verifikasi tautan', url: null },
    ],
    active: true,
    structureReady: true,
  },
];

// ============================================================================
// HONEST IMPACT STATS (P0-1: No unverified numbers attributed to BI SK)
// ============================================================================

export const INITIAL_IMPACT_STATS: ImpactStat[] = [
  {
    id: 'stat-1',
    label: 'Komisariat Kampus Mitra',
    value: '3 Kampus',
    period: 'Periode 2026–2027',
    source: 'Unpatti · UKIM · UIN A. M. Sangadji',
    verified: true,
  },
  {
    id: 'stat-2',
    label: 'Divisi Fungsional Kanonis',
    value: '5 Divisi',
    period: 'Struktur Wilayah & Komisariat',
    source: 'AD/ART Organisasi GenBI Maluku',
    verified: true,
  },
  {
    id: 'stat-3',
    label: 'Program Kerja Aktif',
    value: '6 Program',
    period: 'Tahun Kerja 2026–2027',
    source: 'Rencana Kerja Pengurus Wilayah',
    verified: true,
  },
  {
    id: 'stat-4',
    label: 'Rekapitulasi Penerima Manfaat',
    value: 'Data menyusul',
    period: 'Menunggu audit laporan semester',
    source: 'Belum diverifikasi untuk publikasi',
    verified: false,
  },
];

// ============================================================================
// PROGRAMS ACROSS ALL 5 CANONICAL DIVISIONS (PRD v1.2 Section 5 & 6)
// ============================================================================

export const INITIAL_PROGRAMS: ProgramItem[] = [
  {
    id: 'prog-1',
    title: 'GenBI Mengajar & Edukasi CBP Rupiah Pesisir',
    slug: 'genbi-mengajar-desa-pesisir',
    divisionId: 'div-pendidikan',
    divisionName: 'Pendidikan',
    additionalThemes: ['Literasi Kebanksentralan', 'BI Corner'],
    summary:
      'Edukasi Cinta, Bangga, dan Paham (CBP) Rupiah serta literasi keuangan dasar bagi pelajar sekolah dasar dan menengah di pesisir Pulau Ambon.',
    objective:
      'Meningkatkan pemahaman keaslian dan cara merawat uang Rupiah serta menghidupkan budaya gemar menabung dan membaca di BI Corner kampus.',
    impactMetric: 'Terlaksana rutin di sekolah pesisir & 3 BI Corner kampus mitra',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Pendidikan Wilayah & Komisariat',
    status: 'Active',
    featured: true,
    imageTheme: 'coastal',
  },
  {
    id: 'prog-2',
    title: 'Pendampingan Adopsi QRIS & Katalog UMKM Lokal',
    slug: 'inkubasi-qris-umkm-pangan-lokal',
    divisionId: 'div-kewirausahaan',
    divisionName: 'Kewirausahaan',
    additionalThemes: ['UMKM', 'Sistem Pembayaran Digital'],
    summary:
      'Pendampingan literasi pembayaran digital QRIS, pencatatan keuangan usaha mikro, dan peningkatan mutu kemasan produk olahan pangan lokal Maluku.',
    objective:
      'Memperluas ekosistem transaksi non-tunai bagi pelaku usaha mikro di sekitar kawasan kampus dan sentra kuliner Kota Ambon.',
    impactMetric: 'Pendampingan bertahap pelaku UMKM binaan komisariat',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Kewirausahaan Wilayah & Komisariat',
    status: 'Active',
    featured: true,
    imageTheme: 'qris',
  },
  {
    id: 'prog-3',
    title: 'Pentas Seni Budaya Kepulauan & Kampanye Rupiah Berdaulat',
    slug: 'pentas-seni-budaya-kepulauan-maluku',
    divisionId: 'div-kreativitas',
    divisionName: 'Kreativitas dan Seni',
    additionalThemes: ['Seni Budaya Maluku', 'Edukasi Publik'],
    summary:
      'Pementasan musik akustik kepulauan, tarian tradisional Maluku, dan lomba karya seni visual mahasiswa untuk menyosialisasikan kebanksentralan secara inklusif.',
    objective:
      'Menghadirkan pendekatan budaya lokal dan seni pertunjukan sebagai medium komunikasi publik yang dekat dengan generasi muda Maluku.',
    impactMetric: 'Kolaborasi sanggar seni kampus di 3 komisariat aktif',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Kreativitas dan Seni Wilayah',
    status: 'Active',
    featured: true,
    imageTheme: 'cultural',
  },
  {
    id: 'prog-4',
    title: 'Buletin Digital Kebanksentralan & Pojok Edukasi QRIS',
    slug: 'buletin-digital-kominfo-genbi-maluku',
    divisionId: 'div-kominfo',
    divisionName: 'Kominfo',
    additionalThemes: ['Literasi Digital', 'Publikasi Resmi'],
    summary:
      'Produksi infografik berkala mengenai pengendalian inflasi daerah, keamanan transaksi digital, serta pengelolaan dokumentasi terpadu kegiatan wilayah.',
    objective:
      'Menyediakan informasi publik yang akurat, terverifikasi, dan mudah diakses oleh mahasiswa serta masyarakat umum di Provinsi Maluku.',
    impactMetric: 'Publikasi rutin kanal resmi & pengarsipan dokumentasi',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Kominfo Wilayah & Komisariat',
    status: 'Active',
    featured: true,
    imageTheme: 'leadership',
  },
  {
    id: 'prog-5',
    title: 'Konservasi Mangrove & Aksi Bersih Pesisir Teluk Ambon',
    slug: 'konservasi-mangrove-teluk-ambon',
    divisionId: 'div-lingkungan',
    divisionName: 'Lingkungan Hidup',
    additionalThemes: ['Ekonomi Hijau', 'Ketahanan Pesisir'],
    summary:
      'Penanaman dan pemantauan bibit bakau (mangrove) di kawasan pesisir Teluk Ambon disertai edukasi pemilahan sampah plastik berbasis komunitas.',
    objective:
      'Menjaga keberlanjutan ekosistem pesisir pulau kecil dan membangun kesadaran lingkungan hidup di kalangan mahasiswa serta warga pesisir.',
    impactMetric: 'Rehabilitasi berkala sabuk hijau pesisir Teluk Ambon',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Lingkungan Hidup Wilayah & Komisariat',
    status: 'Active',
    featured: true,
    imageTheme: 'mangrove',
  },
  {
    id: 'prog-6',
    title: 'Diskusi Akademik & Bedah Buku Ekonomi di BI Corner',
    slug: 'revitalisasi-bi-corner-kampus',
    divisionId: 'div-pendidikan',
    divisionName: 'Pendidikan',
    additionalThemes: ['Kepemimpinan', 'Riset Mahasiswa'],
    summary:
      'Forum diskusi tematik ekonomi daerah, pelatihan penulisan esai ilmiah, dan pemanfaatan koleksi referensi di BI Corner kampus mitra.',
    objective:
      'Memperkuat kapasitas akademik dan kepemimpinan anggota GenBI sebagai Future Leaders di Provinsi Maluku.',
    impactMetric: 'Terlaksana di BI Corner Unpatti, UKIM, dan UIN A. M. Sangadji',
    impactPeriod: 'Periode 2026–2027',
    verifiedImpact: true,
    executingUnit: 'Divisi Pendidikan Tiga Komisariat',
    status: 'Active',
    featured: false,
    imageTheme: 'scholarship',
  },
];

// ============================================================================
// POSTS / BERITA (WITH REAL SLUGS & HUMAN DATES)
// ============================================================================

export const INITIAL_POSTS: PostItem[] = [
  {
    id: 'post-1',
    title: 'GenBI Mengajar ke Desa Pesisir: Edukasi CBP Rupiah untuk Siswa SD di Pulau Ambon',
    slug: 'genbi-mengajar-ke-desa-pesisir-pulau-ambon',
    summary:
      'Program literasi keuangan untuk siswa sekolah dasar di Pulau Ambon melalui metode belajar interaktif mengenali keaslian Rupiah dan budaya menabung sejak dini.',
    content: [
      'AMBON — Komunitas Generasi Baru Indonesia (GenBI) Wilayah Maluku menyelenggarakan kegiatan GenBI Mengajar ke Desa Pesisir yang menjangkau sekolah dasar di pesisir Pulau Ambon. Kegiatan yang digagas oleh Divisi Pendidikan ini dirancang untuk memperkenalkan konsep Cinta, Bangga, dan Paham (CBP) Rupiah kepada siswa melalui pendekatan bercerita dan permainan edukatif.',
      'Para siswa mengikuti sesi pengenalan ciri-ciri keaslian uang Rupiah melalui metode 3D (Dilihat, Diraba, Diterawang) serta cara merawat uang kertas melalui 5J (Jangan dilipat, Jangan dicoret, Jangan distapler, Jangan diremas, dan Jangan dibasahi). Relawan dari komisariat Universitas Pattimura, UKIM, dan UIN A. M. Sangadji turut menyumbangkan buku bacaan literasi untuk sudut baca sekolah.',
      'Melalui kegiatan ini, GenBI Maluku menjalankan perannya sebagai mitra komunikasi kebijakan kebanksentralan (Frontliners) sekaligus menghadirkan manfaat langsung bagi pendidikan dasar di wilayah kepulauan.',
    ],
    category: 'Pendidikan',
    divisionId: 'div-pendidikan',
    author: 'Marlen Tupamahu',
    authorRole: 'Koordinator Divisi Pendidikan Wilayah',
    publishedAt: '2026-10-18',
    readTimeMinutes: 4,
    status: 'Published',
    featured: true,
    unitId: 'unit-wilayah',
    unitLabel: 'GenBI Maluku (Wilayah)',
    imageCaption:
      'Kegiatan edukasi Cinta, Bangga, Paham (CBP) Rupiah bersama pelajar sekolah dasar di pesisir Pulau Ambon.',
    imageTheme: 'coastal',
  },
  {
    id: 'post-2',
    title: 'Pendampingan Literasi Pembayaran Digital QRIS bagi Pelaku UMKM Kuliner Tradisional Ambon',
    slug: 'pendampingan-qris-pedagang-kuliner-ambon',
    summary:
      'Divisi Kewirausahaan GenBI Maluku mendampingi pelaku usaha kuliner sagu dan pangan lokal memahami manfaat transaksi non-tunai menggunakan standar QRIS.',
    content: [
      'AMBON — Dalam mendukung perluasan ekosistem pembayaran digital di Kota Ambon, Divisi Kewirausahaan GenBI Maluku mengadakan kegiatan sosialisasi dan pendampingan penggunaan Quick Response Code Indonesian Standard (QRIS) bagi pelaku usaha mikro kuliner lokal.',
      'Anggota GenBI memberikan penjelasan praktis mengenai tata cara pendaftaran merchant melalui Penyedia Jasa Pembayaran (PJP) resmi, keamanan bertransaksi menggunakan kode QR, serta pencatatan arus kas harian agar terpisah dari pengeluaran rumah tangga.',
      'Pendampingan lapangan ini diharapkan mempermudah pedagang kuliner tradisional dalam melayani pembeli secara cepat, higienis, dan tercatat.',
    ],
    category: 'Kewirausahaan',
    divisionId: 'div-kewirausahaan',
    author: 'Yohanes Pattinasarany',
    authorRole: 'Koordinator Komisariat Universitas Pattimura',
    publishedAt: '2026-10-12',
    readTimeMinutes: 5,
    status: 'Published',
    featured: true,
    unitId: 'unit-unpatti',
    unitLabel: 'Komisariat Universitas Pattimura',
    imageCaption:
      'Pendampingan pembayaran digital QRIS bersama pelaku UMKM pangan lokal di Kota Ambon.',
    imageTheme: 'qris',
  },
  {
    id: 'post-3',
    title: 'Kolaborasi Penanaman Bibit Mangrove dan Aksi Bersih Pesisir di Kawasan Teluk Ambon',
    slug: 'aksi-tanam-bibit-mangrove-pesisir-teluk-ambon',
    summary:
      'Divisi Lingkungan Hidup GenBI Maluku bersama pemuda lokal melaksanakan rehabilitasi bakau dan edukasi pengurangan sampah plastik sekali pakai.',
    content: [
      'AMBON — Divisi Lingkungan Hidup GenBI Maluku bersama pengurus komisariat UIN A. M. Sangadji, Universitas Pattimura, dan UKIM melaksanakan aksi penanaman bibit mangrove di kawasan pesisir Teluk Ambon.',
      'Kawasan sabuk hijau bakau memiliki peran penting dalam menahan abrasi pantai dan menjaga tempat pemijahan biota laut di perairan teluk. Selain penanaman bibit, anggota GenBI melakukan aksi bersih pesisir serta memilah sampah anorganik untuk disalurkan ke mitra pengelolaan daur ulang.',
      'Kegiatan ini akan terus dipantau secara berkala oleh pengurus bidang lingkungan hidup guna memastikan bibit yang ditanam dapat tumbuh dengan baik.',
    ],
    category: 'Lingkungan Hidup',
    divisionId: 'div-lingkungan',
    author: 'Siti Rahmah Latuconsina',
    authorRole: 'Koordinator Komisariat UIN A. M. Sangadji',
    publishedAt: '2026-09-29',
    readTimeMinutes: 4,
    status: 'Published',
    featured: true,
    unitId: 'unit-uin',
    unitLabel: 'Komisariat UIN A. M. Sangadji',
    imageCaption:
      'Aksi penanaman bibit mangrove di kawasan pesisir Teluk Ambon.',
    imageTheme: 'mangrove',
  },
  {
    id: 'post-4',
    title: 'Sosialisasi Informasi Bantuan Pendidikan Bank Indonesia di Tiga Kampus Mitra Maluku',
    slug: 'sosialisasi-beasiswa-bank-indonesia-2026-maluku',
    summary:
      'Panduan alur seleksi administratif, penulisan motivation letter, dan informasi kanal pendaftaran resmi bagi mahasiswa Unpatti, UKIM, dan UIN A. M. Sangadji.',
    content: [
      'AMBON — Menjelang periode seleksi Bantuan Pendidikan (Beasiswa) Bank Indonesia, Divisi Kominfo bersama pengurus wilayah menggelar sosialisasi terbuka bagi mahasiswa Universitas Pattimura, UKIM, dan UIN A. M. Sangadji.',
      'Dalam kegiatan ini, pengurus berbagi pengalaman mengenai cara mempersiapkan berkas akademik yang lengkap, menyusun surat motivasi yang mencerminkan semangat pengabdian sosial, serta mengenali tugas dan peran komunitas GenBI.',
      'Pengurus menegaskan kembali bahwa seluruh proses seleksi Beasiswa Bank Indonesia tidak dipungut biaya dan website GenBI Maluku tidak menghimpun dokumen pribadi pendaftar.',
    ],
    category: 'Pengumuman',
    divisionId: 'div-kominfo',
    author: 'Gracia Lekatompessy',
    authorRole: 'Sekretaris Umum GenBI Maluku',
    publishedAt: '2026-09-15',
    readTimeMinutes: 6,
    status: 'Published',
    featured: false,
    unitId: 'unit-ukim',
    unitLabel: 'Komisariat UKIM',
    imageCaption:
      'Kegiatan sosialisasi informasi Bantuan Pendidikan Bank Indonesia di kampus mitra.',
    imageTheme: 'scholarship',
  },
  {
    id: 'post-5',
    title: 'Malam Apresiasi Kreativitas dan Seni Budaya Kepulauan Anggota GenBI Maluku',
    slug: 'malam-apresiasi-kreativitas-dan-seni-genbi-maluku',
    summary:
      'Divisi Kreativitas dan Seni menampilkan pertunjukan musik tradisional, puisi kepulauan, dan pameran poster edukasi Rupiah karya mahasiswa.',
    content: [
      'AMBON — Divisi Kreativitas dan Seni GenBI Maluku menyelenggarakan panggung apresiasi seni yang memadukan pertunjukan musik akustik daerah, pembacaan puisi bertema bahari, serta pameran desain poster edukasi Cinta, Bangga, Paham Rupiah.',
      'Kegiatan ini menjadi ruang ekspresi bagi anggota dari tiga komisariat kampus untuk mengemas pesan-pesan literasi keuangan ke dalam karya seni yang komunikatif bagi masyarakat luas.',
    ],
    category: 'Kreativitas dan Seni',
    divisionId: 'div-kreativitas',
    author: 'Devina Nikijuluw',
    authorRole: 'Koordinator Wilayah Divisi Kreativitas dan Seni',
    publishedAt: '2026-08-22',
    readTimeMinutes: 5,
    status: 'Published',
    featured: false,
    unitId: 'unit-wilayah',
    unitLabel: 'GenBI Maluku (Wilayah)',
    imageCaption:
      'Gelar karya Divisi Kreativitas dan Seni GenBI Maluku bersama mahasiswa.',
    imageTheme: 'cultural',
  },
  {
    id: 'post-6',
    title: 'Draf Panduan Standar Dokumentasi & Publikasi Komisariat 2026–2027',
    slug: 'draf-panduan-standar-dokumentasi-komisariat',
    summary:
      'Dokumen internal penyusunan jadwal editorial dan verifikasi hak pakai foto kegiatan sebelum diajukan ke editor wilayah.',
    content: [
      'Dokumen ini masih berstatus draf di meja penyuntingan Divisi Kominfo Wilayah dan tidak ditampilkan pada halaman publik.',
    ],
    category: 'Kominfo',
    divisionId: 'div-kominfo',
    author: 'Christy Louhenapessy',
    authorRole: 'Koordinator Komisariat UKIM',
    publishedAt: '2026-10-25',
    readTimeMinutes: 3,
    status: 'Draft',
    featured: false,
    unitId: 'unit-wilayah',
    unitLabel: 'GenBI Maluku (Wilayah)',
    imageCaption: 'Rapat penyusunan standar publikasi internal di ruang baca kampus.',
    imageTheme: 'leadership',
  },
];

// ============================================================================
// AGENDA & KEGIATAN (PRD v1.2 Section 5: Tab Berita & Kegiatan)
// ============================================================================

export const INITIAL_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    title: 'Sosialisasi Informasi & Klinik Motivation Letter Beasiswa BI',
    slug: 'klinik-motivation-letter-beasiswa-bi',
    date: '2026-11-08',
    endDate: '2026-11-08',
    timeRange: '09:00 – 12:30 WIT',
    location: 'Ruang Diskusi BI Corner Kampus Mitra & Daring',
    organizerUnit: 'GenBI Maluku (Wilayah)',
    divisionName: 'Pendidikan',
    category: 'Pengumuman',
    registrationOpen: true,
    registrationUrl: '/#bantuan-pendidikan',
    summary:
      'Sesi tanya-jawab terbuka mengenai kelengkapan dokumen administratif dan tips menghadapi tahapan seleksi wawancara Beasiswa Bank Indonesia.',
    status: 'Published',
  },
  {
    id: 'evt-2',
    title: 'Kelas Literasi CBP Rupiah & Pojok Baca Pesisir Leihitu',
    slug: 'kelas-literasi-cbp-rupiah-pesisir-leihitu',
    date: '2026-11-15',
    endDate: '2026-11-16',
    timeRange: '08:30 – 16:00 WIT',
    location: 'Kecamatan Leihitu, Pulau Ambon',
    organizerUnit: 'Komisariat UIN A. M. Sangadji',
    divisionName: 'Pendidikan',
    category: 'Pendidikan',
    registrationOpen: true,
    registrationUrl: '#kontak',
    summary:
      'Kegiatan pengabdian masyarakat terpadu meliputi edukasi pengenalan uang Rupiah layak edar dan donasi buku bacaan.',
    status: 'Published',
  },
  {
    id: 'evt-3',
    title: 'Lokakarya Foto Produk & Katalog Digital UMKM Mahasiswa',
    slug: 'lokakarya-katalog-digital-umkm-mahasiswa',
    date: '2026-11-24',
    endDate: '2026-11-24',
    timeRange: '13:30 – 17:00 WIT',
    location: 'Aula Komisariat UKIM, Kota Ambon',
    organizerUnit: 'Komisariat UKIM',
    divisionName: 'Kewirausahaan',
    category: 'Kewirausahaan',
    registrationOpen: true,
    registrationUrl: '#kontak',
    summary:
      'Pelatihan teknik fotografi produk kemasan sederhana dan penyusunan katalog promosi digital bagi wirausaha muda kampus.',
    status: 'Published',
  },
  {
    id: 'evt-4',
    title: 'Aksi Tanam Bakau & Audit Sampah Plastik Pesisir Teluk Ambon',
    slug: 'aksi-tanam-bakau-teluk-ambon-september',
    date: '2026-09-29',
    endDate: '2026-09-29',
    timeRange: '07:30 – 12:00 WIT',
    location: 'Kawasan Pesisir Passo, Teluk Ambon Dalam',
    organizerUnit: 'GenBI Maluku (Wilayah)',
    divisionName: 'Lingkungan Hidup',
    category: 'Lingkungan Hidup',
    registrationOpen: false,
    registrationUrl: '/galeri',
    summary:
      'Kegiatan telah selesai dilaksanakan dan dokumentasi visual tersedia pada album Galeri Lingkungan Hidup.',
    documentationAlbumId: 'gal-3',
    status: 'Published',
  },
];

// ============================================================================
// GALLERY ALBUMS (1 Activity can have multiple photos/videos)
// ============================================================================

export const INITIAL_GALLERY_ALBUMS: GalleryAlbum[] = [
  {
    id: 'gal-album-1',
    title: 'Kegiatan Kelas Inspirasi & Edukasi CBP Rupiah Pesisir',
    category: 'Pendidikan',
    date: '2026-10-18',
    location: 'Pesisir Pulau Ambon',
    photographer: 'Arsip Visual Divisi Kominfo',
    description:
      'Kegiatan belajar interaktif mengenali keaslian uang Rupiah bersama siswa sekolah dasar di desa pesisir Pulau Ambon.',
    visualTheme: 'coastal',
    featured: true,
    usedByPostSlug: 'genbi-mengajar-ke-desa-pesisir-pulau-ambon',
    items: [
      {
        id: 'gal-item-1a',
        title: 'Suasana Belajar di Ruang Kelas Pesisir',
        caption: 'Siswa antusias mengangkat uang Rupiah saat sesi pengenalan ciri keaslian 3D.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'coastal',
      },
      {
        id: 'gal-item-1b',
        title: 'Penyerahan Buku & Alat Tulis',
        caption: 'Perwakilan pengurus menyerahkan donasi buku bacaan kepada guru SD setempat.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'coastal',
      },
      {
        id: 'gal-item-1c',
        title: 'Video Singkat Keseruan Kelas Inspirasi',
        caption: 'Dokumentasi video ringkas interaksi relawan GenBI dengan anak-anak pesisir.',
        mediaType: 'Video',
        durationOrResolution: 'Video · 02:15',
        visualTheme: 'coastal',
      },
    ],
  },
  {
    id: 'gal-album-2',
    title: 'Pendampingan Literasi QRIS Pelaku Usaha Kuliner',
    category: 'Kewirausahaan',
    date: '2026-10-12',
    location: 'Kota Ambon',
    photographer: 'Arsip Visual Divisi Kominfo',
    description:
      'Pendampingan adopsi sistem pembayaran digital QRIS bagi pedagang kuliner lokal oleh anggota GenBI Maluku.',
    visualTheme: 'qris',
    featured: true,
    usedByPostSlug: 'pendampingan-qris-pedagang-kuliner-ambon',
    items: [
      {
        id: 'gal-item-2a',
        title: 'Pemasangan Stiker QRIS di Tenant UMKM',
        caption: 'Anggota divisi kewirausahaan memasang QRIS standar Bank Indonesia di lapak kuliner.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'qris',
      },
      {
        id: 'gal-item-2b',
        title: 'Simulasi Transaksi Non-Tunai',
        caption: 'Pedagang mencoba melakukan pemindaian QRIS pertama menggunakan ponsel.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'qris',
      },
    ],
  },
  {
    id: 'gal-album-3',
    title: 'Rehabilitasi Sabuk Hijau Bakau Teluk Ambon',
    category: 'Lingkungan Hidup',
    date: '2026-09-29',
    location: 'Pesisir Teluk Ambon',
    photographer: 'Arsip Visual Divisi Kominfo',
    description:
      'Aksi penanaman bibit mangrove bersama masyarakat pesisir untuk menjaga ekosistem Teluk Ambon.',
    visualTheme: 'mangrove',
    featured: true,
    usedByPostSlug: 'aksi-tanam-bibit-mangrove-pesisir-teluk-ambon',
    items: [
      {
        id: 'gal-item-3a',
        title: 'Penanaman Bibit Mangrove Bersama',
        caption: 'Relawan bersama warga menanam bibit bakau di lumpur pasang surut.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'mangrove',
      },
      {
        id: 'gal-item-3b',
        title: 'Pembersihan Sampah Pesisir',
        caption: 'Pengumpulan botol plastik dan sampah anorganik di sekitar akar bakau.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'mangrove',
      },
    ],
  },
  {
    id: 'gal-album-4',
    title: 'Rangkuman Orientasi & Rapat Kerja Wilayah',
    category: 'Kominfo',
    date: '2026-09-05',
    location: 'Kota Ambon',
    photographer: 'Divisi Kominfo GenBI Maluku',
    description:
      'Dokumentasi penyusunan program kerja lima divisi fungsional GenBI Maluku periode 2026–2027.',
    visualTheme: 'leadership',
    featured: false,
    items: [
      {
        id: 'gal-item-4a',
        title: 'Sidang Pleno Pengurus Wilayah',
        caption: 'Pemapar program kerja masing-masing divisi di hadapan pembina.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'leadership',
      },
      {
        id: 'gal-item-4b',
        title: 'Video Highlight Rakerwil',
        caption: 'Kompilasi momen penting dan semangat kebersamaan pengurus.',
        mediaType: 'Video',
        durationOrResolution: 'Video · 03:45',
        visualTheme: 'leadership',
      },
    ],
  },
  {
    id: 'gal-album-5',
    title: 'Gelar Karya Kreativitas dan Seni Kepulauan',
    category: 'Kreativitas dan Seni',
    date: '2026-08-22',
    location: 'Kota Ambon',
    photographer: 'Divisi Kreativitas dan Seni',
    description:
      'Pementasan seni budaya kepulauan Maluku dan pameran poster edukasi Rupiah karya mahasiswa GenBI.',
    visualTheme: 'cultural',
    featured: false,
    items: [
      {
        id: 'gal-item-5a',
        title: 'Pementasan Tarian Tradisional',
        caption: 'Penampilan tari daerah oleh anggota komisariat UKIM.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'cultural',
      },
    ],
  },
  {
    id: 'gal-album-6',
    title: 'Diskusi Bedah Buku Ekonomi di BI Corner Kampus',
    category: 'Pendidikan',
    date: '2026-08-10',
    location: 'BI Corner Kampus Mitra Ambon',
    photographer: 'Divisi Pendidikan GenBI Maluku',
    description:
      'Kegiatan diskusi literasi kebanksentralan dan penulisan karya ilmiah di fasilitas BI Corner.',
    visualTheme: 'leadership',
    featured: false,
    items: [
      {
        id: 'gal-item-6a',
        title: 'Sesi Pemaparan Diskusi Buku',
        caption: 'Bedah buku kebijakan moneter dan perbankan di ruang baca BI Corner.',
        mediaType: 'Photo',
        durationOrResolution: 'Foto HD · 16:9',
        visualTheme: 'leadership',
      },
    ],
  },
];

// ============================================================================
// TWO-TIER OFFICERS (STRICT SEPARATION: WILAYAH VS 3 KOMISARIAT)
// ============================================================================

export const INITIAL_MEMBERS: MemberOfficer[] = [
  // --- TINGKAT WILAYAH: GENBI MALUKU (unit-wilayah) ---
  {
    id: 'mem-w1',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Rivaldo Wattimena',
    role: 'Ketua Umum',
    divisionName: 'Pengurus Inti',
    major: 'Ilmu Ekonomi & Studi Pembangunan',
    period: '2026–2027',
    bio: 'Mengoordinasikan pelaksanaan program strategis tingkat wilayah dan sinergi lintas tiga komisariat kampus di Provinsi Maluku.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-w1b',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Samuel Pattiwael',
    role: 'Wakil Ketua Umum',
    divisionName: 'Pengurus Inti',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mendampingi Ketua Umum dalam pengawasan koordinasi internal lima divisi wilayah dan sinergi lintas komisariat.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-w2',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Gracia Lekatompessy',
    role: 'Sekretaris Umum',
    divisionName: 'Pengurus Inti',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Bertanggung jawab atas tata kelola kesekretariatan wilayah, pengarsipan surat keputusan, dan laporan evaluasi berkala.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-w3',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Nadia Latuconsina',
    role: 'Bendahara Umum',
    divisionName: 'Pengurus Inti',
    major: 'Ekonomi Syariah',
    period: '2026–2027',
    bio: 'Mengelola perencanaan dan pertanggungjawaban anggaran kegiatan tingkat wilayah secara transparan.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-w3b',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Esterina Pattipeilohy',
    role: 'Koordinator Media Wilayah',
    divisionName: 'Pengurus Inti',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mengoordinasikan strategi publikasi resmi, dokumentasi kegiatan, serta konsistensi narasi visual tingkat wilayah dan komisariat.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-w4',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Marlen Tupamahu',
    role: 'Koordinator Wilayah Divisi Pendidikan',
    divisionId: 'div-pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Merancang kurikulum GenBI Mengajar ke Desa Pesisir dan pemanfaatan fasilitas BI Corner tingkat wilayah.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-w5',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Ahmad Fauzi Pelu',
    role: 'Koordinator Wilayah Divisi Kewirausahaan',
    divisionId: 'div-kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Perbankan Syariah',
    period: '2026–2027',
    bio: 'Mengoordinasikan program pendampingan QRIS dan pengembangan kapasitas UMKM binaan di tingkat wilayah.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-w6',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Devina Nikijuluw',
    role: 'Koordinator Wilayah Divisi Kreativitas dan Seni',
    divisionId: 'div-kreativitas',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mengembangkan program apresiasi seni budaya kepulauan Maluku sebagai medium sosialisasi kebanksentralan.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-w7',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Reynaldi Tahapary',
    role: 'Koordinator Wilayah Divisi Kominfo',
    divisionId: 'div-kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Mengelola standar identitas visual, redaksi website resmi, dan publikasi konten edukasi digital GenBI Maluku.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-w8',
    unitId: 'unit-wilayah',
    scope: 'wilayah',
    unitName: 'GenBI Maluku (Wilayah)',
    campus: null,
    name: 'Fikri Haikal Ollong',
    role: 'Koordinator Wilayah Divisi Lingkungan Hidup',
    divisionId: 'div-lingkungan',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Kelautan',
    period: '2026–2027',
    bio: 'Memimpin program rehabilitasi mangrove Teluk Ambon dan kemitraan bank sampah pemuda pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },

  // --- KOMISARIAT 1: UNIVERSITAS PATTIMURA (unit-unpatti) ---
  {
    id: 'mem-u1',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Yohanes Pattinasarany',
    role: 'Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Manajemen Keuangan',
    period: '2026–2027',
    bio: 'Memimpin pelaksanaan program kerja komisariat di lingkungan kampus Universitas Pattimura Poka.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-u1b',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Priscilla Noya',
    role: 'Wakil Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Membantu Koordinator Komisariat dalam mengoordinasikan lima divisi kerja di Universitas Pattimura.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-u2',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Sterling Sahureka',
    role: 'Sekretaris Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Ilmu Hukum',
    period: '2026–2027',
    bio: 'Mengelola administrasi surat-menyurat, pendataan anggota aktif, dan dokumentasi rapat komisariat Unpatti.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-u2b',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Fitriani Ohorella',
    role: 'Bendahara Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Mengelola pembukuan kas internal dan laporan keuangan kegiatan Komisariat Universitas Pattimura.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-u3',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Melisa Tuhumury',
    role: 'Koordinator Divisi Pendidikan Komisariat',
    divisionId: 'div-pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Menggerakkan jadwal piket literasi dan bedah buku di fasilitas BI Corner Universitas Pattimura.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },

  // --- KOMISARIAT 2: UKIM (unit-ukim) ---
  {
    id: 'mem-k1',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Christy Louhenapessy',
    role: 'Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mengoordinasikan pengurus dan lima divisi kerja pada Komisariat Universitas Kristen Indonesia Maluku (UKIM).',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-k1b',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Tetelepta',
    role: 'Wakil Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Hukum',
    period: '2026–2027',
    bio: 'Mendampingi Koordinator Komisariat dalam sinergi antar-divisi dan pembinaan anggota di lingkungan kampus UKIM.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-k1c',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Jessica Soumokil',
    role: 'Sekretaris Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Menyusun arsip persuratan, notulensi rapat, dan pelaporan administrasi Komisariat UKIM.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-k1d',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Kevin Patinama',
    role: 'Bendahara Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mengatur pengelolaan dana operasional dan pertanggungjawaban keuangan kegiatan Komisariat UKIM.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-k2',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Gilbert Manuhutu',
    role: 'Koordinator Divisi Kewirausahaan Komisariat',
    divisionId: 'div-kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mendampingi inkubasi wirausaha mahasiswa dan pelatihan katalog digital di lingkungan kampus UKIM.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-k3',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Gloria Hahury',
    role: 'Koordinator Divisi Kreativitas dan Seni Komisariat',
    divisionId: 'div-kreativitas',
    divisionName: 'Kreativitas dan Seni',
    major: 'Teologi',
    period: '2026–2027',
    bio: 'Mengoordinasikan tim paduan suara, musik akustik, dan kreasi seni pertunjukan anggota Komisariat UKIM.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },

  // --- KOMISARIAT 3: UIN A. M. SANGADJI (unit-uin) ---
  {
    id: 'mem-i1',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Siti Rahmah Latuconsina',
    role: 'Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Ekonomi Syariah',
    period: '2026–2027',
    bio: 'Memimpin sinergi lima divisi komisariat di lingkungan kampus UIN A. M. Sangadji.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-i1b',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Fajar Assagaff',
    role: 'Wakil Koordinator Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Perbankan Syariah',
    period: '2026–2027',
    bio: 'Mendampingi Koordinator Komisariat dalam koordinasi internal divisi dan kemitraan kampus di UIN A. M. Sangadji.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-i1c',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Aisyah Ely',
    role: 'Sekretaris Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Manajemen Pendidikan Islam',
    period: '2026–2027',
    bio: 'Mengelola tata persuratan, database anggota komisariat, serta dokumentasi rapat Komisariat UIN A. M. Sangadji.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-i1d',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Muhammad Rizal Wally',
    role: 'Bendahara Komisariat',
    divisionName: 'Pengurus Inti',
    major: 'Akuntansi Syariah',
    period: '2026–2027',
    bio: 'Bertanggung jawab atas pencatatan anggaran dan pelaporan kas kegiatan Komisariat UIN A. M. Sangadji.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-i2',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rizky Ramadhan Marasabessy',
    role: 'Koordinator Divisi Kominfo Komisariat',
    divisionId: 'div-kominfo',
    divisionName: 'Kominfo',
    major: 'Jurnalistik Islam',
    period: '2026–2027',
    bio: 'Mengelola publikasi kegiatan komisariat, penulisan rilis berita kampus, dan edukasi media sosial.',
    photoConsent: true,
    portraitKey: 'koord-pria',
  },
  {
    id: 'mem-i3',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Nurmala Rumra',
    role: 'Koordinator Divisi Lingkungan Hidup Komisariat',
    divisionId: 'div-lingkungan',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mengoordinasikan aksi edukasi sampah terpilah dan pembibitan tanaman pesisir bersama anggota komisariat.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },  {
    id: 'mem-unpatti-gen-001',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Daniel Sahertian',
    role: 'Koordinator Divisi Kewirausahaan Komisariat',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-002',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dewi Tuasikal',
    role: 'Koordinator Divisi Kreativitas dan Seni Komisariat',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Mengelola sanggar dan latihan seni anggota komisariat.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-unpatti-gen-003',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Rumbewas',
    role: 'Koordinator Divisi Kominfo Komisariat',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-004',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Rina Titahena',
    role: 'Koordinator Divisi Lingkungan Hidup Komisariat',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-unpatti-gen-005',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-006',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-007',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-008',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-009',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-010',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-011',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-012',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-013',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-014',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mengajar dan mendampingi literasi keuangan bagi pelajar di sekitar kampus.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-015',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-016',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-017',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-018',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-019',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-020',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-021',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-022',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-023',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-024',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-025',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-026',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-027',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-028',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-029',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-030',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-031',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-032',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-033',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-034',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Membuat konten visual dan pertunjukan seni untuk kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-035',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-036',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-037',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-038',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-039',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-040',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-041',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-042',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-043',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-044',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-045',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-046',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-047',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Obed Warinussy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-048',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Siti Rumagia',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-049',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Imanuel Matulessy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-050',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Citra Laturuwan',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-051',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Erick Rumbewas',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-052',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Intan Kambuaya',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-unpatti-gen-053',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Dimas Sahetapy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-unpatti-gen-054',
    unitId: 'unit-unpatti',
    scope: 'komisariat',
    unitName: 'Komisariat Universitas Pattimura',
    campus: 'Universitas Pattimura',
    name: 'Ratu Hiariej',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Menggerakkan aksi bersih kampus dan edukasi sampah terpilah.',
    photoConsent: true,
    portraitKey: 'sekretaris-wanita',
  },
  {
    id: 'mem-ukim-gen-001',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Fitri Noor',
    role: 'Koordinator Divisi Pendidikan Komisariat',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Mendampingi siswa dalam memahami Rupiah dan kebanksentralan.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-002',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Erick Pical',
    role: 'Koordinator Divisi Kominfo Komisariat',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Mengelola publikasi dan dokumentasi kegiatan komisariat.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-003',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahetapy',
    role: 'Koordinator Divisi Lingkungan Hidup Komisariat',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-ukim-gen-004',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-005',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-006',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-007',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-008',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-009',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-010',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-011',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-012',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-013',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-014',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-015',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-016',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-017',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-018',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-019',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-020',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-021',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-022',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-023',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-024',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-025',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-026',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-027',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-028',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-029',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-030',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-031',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-032',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-033',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-034',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-035',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-036',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-037',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-038',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-039',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-040',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-041',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-042',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-043',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-044',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-045',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-046',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Daniel Dimara',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-047',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Rina Monim',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-048',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Bagas Latuhihin',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-049',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Sari Sahertian',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-050',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Natan Titahelu',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-051',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Zahra Noor',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-ukim-gen-052',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Mario Titahena',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-ukim-gen-053',
    unitId: 'unit-ukim',
    scope: 'komisariat',
    unitName: 'Komisariat UKIM',
    campus: 'UKIM',
    name: 'Vina Pattipilohy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-001',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Lestari Monim',
    role: 'Koordinator Divisi Pendidikan Komisariat',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Mendampingi siswa dalam memahami Rupiah dan kebanksentralan.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-002',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Dimas Saiba',
    role: 'Koordinator Divisi Kewirausahaan Komisariat',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Mendampingi pelaku UMKM dalam pemasaran digital dan pencatatan usaha.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-003',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Matulessy',
    role: 'Koordinator Divisi Kreativitas dan Seni Komisariat',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'koord-wanita',
  },
  {
    id: 'mem-uin-gen-004',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-005',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-006',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-007',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-008',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-009',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Ekonomi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-010',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Bahasa Indonesia',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-011',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Matematika',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-012',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Sejarah',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-013',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Pendidikan',
    divisionName: 'Pendidikan',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Membantu kelas belajar masyarakat secara sukarela.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-014',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-015',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-016',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-017',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-018',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-019',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Manajemen',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-020',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Akuntansi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-021',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ekonomi Pembangunan',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-022',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Ilmu Ekonomi',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-023',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Kewirausahaan',
    divisionName: 'Kewirausahaan',
    major: 'Agribisnis',
    period: '2026–2027',
    bio: 'Membantu promosi produk lokal melalui bazar kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-024',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-025',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-026',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-027',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-028',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-029',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Seni Rupa',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-030',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-031',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Desain Komunikasi Visual',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-032',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Pendidikan Seni',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-033',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Kreativitas dan Seni',
    divisionName: 'Kreativitas dan Seni',
    major: 'Sastra Indonesia',
    period: '2026–2027',
    bio: 'Mendokumentasikan kegiatan melalui foto dan desain publikasi.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-034',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-035',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-036',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-037',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-038',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-039',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Komunikasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-040',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Ilmu Perpustakaan',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-041',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Sistem Informasi',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-042',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Hubungan Masyarakat',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-043',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Kominfo',
    divisionName: 'Kominfo',
    major: 'Teknik Informatika',
    period: '2026–2027',
    bio: 'Membantu pengelolaan media sosial dan konten informasi kampus.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-044',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-045',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-046',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Bagas Dimara',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-047',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Sari Monim',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-048',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Natan Latuhihin',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-049',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Zahra Sahertian',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Pendidikan Biologi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-050',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Mario Titahelu',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Geografi',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-051',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Vina Noor',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Kehutanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },
  {
    id: 'mem-uin-gen-052',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Daniel Titahena',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Perikanan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'ketua-pria',
  },
  {
    id: 'mem-uin-gen-053',
    unitId: 'unit-uin',
    scope: 'komisariat',
    unitName: 'Komisariat UIN A. M. Sangadji',
    campus: 'UIN A. M. Sangadji',
    name: 'Rina Pattipilohy',
    role: 'Anggota Divisi Lingkungan Hidup',
    divisionName: 'Lingkungan Hidup',
    major: 'Ilmu Lingkungan',
    period: '2026–2027',
    bio: 'Mendampingi penanaman dan perawatan bibit tanaman pesisir.',
    photoConsent: true,
    portraitKey: 'bendahara-hijab',
  },

];

// ============================================================================
// SCHOLARSHIP ANNOUNCEMENT (PRD v1.2 Section 5, 6A.4, 8.4 & P0-3)
// ============================================================================

export const INITIAL_SCHOLARSHIP: ScholarshipAnnouncement = {
  id: 'sch-2026',
  batchTitle: 'Informasi Bantuan Pendidikan (Beasiswa) Bank Indonesia Wilayah Maluku',
  period: 'Periode Tahun Akademik 2026/2027',
  startsAt: '2026-10-01',
  endsAt: '2026-11-30',
  status: 'Published',
  quotaInfo: 'Kuota mengikuti penetapan resmi KPwBI Provinsi Maluku pada tiap kampus mitra',
  officialPortalUrl: 'https://www.bi.go.id',
  linkVerificationSource: 'Portal Resmi Bank Indonesia & Biro Kemahasiswaan Kampus Mitra',
  announcementSummary:
    'Program bantuan pendidikan dari Bank Indonesia bagi mahasiswa jenjang S1 berprestasi di perguruan tinggi mitra Provinsi Maluku, disertai pembinaan kepemimpinan terpadu dalam komunitas Generasi Baru Indonesia (GenBI). Situs GenBI Maluku ini hanya menyajikan informasi resmi dan TIDAK menerima atau menyimpan berkas pendaftaran pribadi.',
  eligibleCampuses: [
    'Universitas Pattimura',
    'UKIM',
    'UIN A. M. Sangadji',
  ],
  requirements: [
    'Mahasiswa aktif jenjang S1 pada perguruan tinggi mitra di Maluku: Universitas Pattimura, UKIM, atau UIN A. M. Sangadji.',
    'Telah menyelesaikan sekurang-kurangnya 40 SKS atau berada pada semester 3 (tiga) hingga semester 5 (lima).',
    'Memiliki Indeks Prestasi Kumulatif (IPK) minimal 3.00 (skala 4.00) sesuai ketentuan skema reguler.',
    'Berusia maksimal 23 tahun atau belum berusia 24 tahun pada saat ditetapkan sebagai penerima beasiswa.',
    'Tidak sedang menerima beasiswa dari lembaga lain dan/atau berada dalam status ikatan dinas.',
    'Memiliki pengalaman menjalankan aktivitas sosial yang berdampak bagi masyarakat serta bersedia berperan aktif dalam komunitas GenBI Maluku.',
  ],
  requiredDocuments: [
    'Kartu Tanda Mahasiswa (KTM) dan Kartu Hasil Studi (KHS) yang disahkan oleh pihak fakultas/kampus.',
    'Surat Keterangan Aktif Kuliah dari perguruan tinggi asal.',
    'Motivation Letter dan rencana kontribusi di GenBI Maluku dalam Bahasa Indonesia.',
    'Surat pernyataan tidak sedang menerima beasiswa lain atau ikatan dinas sesuai format resmi kampus.',
    'Surat rekomendasi dari 1 (satu) tokoh akademik atau pembina kemahasiswaan.',
  ],
  stages: [
    {
      stepNumber: '01',
      title: 'Pengumuman & Sosialisasi Kampus',
      dateRange: '1 – 31 Oktober 2026',
      description:
        'Publikasi informasi persyaratan oleh Bagian Kemahasiswaan masing-masing kampus mitra bersama pengurus GenBI Maluku.',
    },
    {
      stepNumber: '02',
      title: 'Penyerahan Berkas melalui Kampus / Kanal Resmi BI',
      dateRange: '1 – 30 November 2026',
      description:
        'Mahasiswa menyerahkan berkas administrasi langsung melalui Biro/Bagian Kemahasiswaan kampus mitra dan kanal resmi yang ditetapkan Bank Indonesia.',
    },
    {
      stepNumber: '03',
      title: 'Seleksi Administrasi & Verifikasi Akademik',
      dateRange: '1 – 12 Desember 2026',
      description:
        'Pemeriksaan kelengkapan dokumen dan kesesuaian kriteria oleh pihak perguruan tinggi mitra dan KPwBI Provinsi Maluku.',
    },
    {
      stepNumber: '04',
      title: 'Seleksi Wawancara Kebanksentralan & Kepemimpinan',
      dateRange: '15 – 22 Desember 2026',
      description:
        'Tahap wawancara untuk menggali wawasan kebanksentralan, komitmen sosial, serta potensi kepemimpinan calon penerima.',
    },
    {
      stepNumber: '05',
      title: 'Penetapan Penerima & Orientasi Anggota Baru GenBI',
      dateRange: 'Januari 2027',
      description:
        'Pengumuman resmi hasil akhir oleh pihak berwenang dan penyambutan anggota baru ke dalam lima divisi GenBI Maluku.',
    },
  ],
  faqs: [
    {
      question:
        'Apakah pendaftaran dilakukan dengan mengunggah KTP atau transkrip nilai di website GenBI Maluku ini?',
      answer:
        'Tidak. Demi keamanan dan perlindungan data pribadi mahasiswa, website GenBI Maluku sama sekali tidak mengumpulkan unggahan KTP, NIM, maupun transkrip nilai. Pendaftaran dan pengumpulan berkas dilakukan melalui Bagian Kemahasiswaan kampus mitra (Universitas Pattimura, UKIM, UIN A. M. Sangadji) atau portal resmi Bank Indonesia.',
    },
    {
      question: 'Apa perbedaan antara GenBI Maluku dan GenBI Maluku Utara?',
      answer:
        'GenBI Maluku berada di bawah pembinaan Kantor Perwakilan Bank Indonesia Provinsi Maluku di Kota Ambon (meliputi komisariat Universitas Pattimura, UKIM, dan UIN A. M. Sangadji). Adapun GenBI Maluku Utara berada di bawah KPwBI Provinsi Maluku Utara di Ternate.',
    },
    {
      question: 'Bagaimana struktur organisasi dan pembagian divisi di GenBI Maluku?',
      answer:
        'GenBI Maluku memiliki struktur dua tingkat yang terpisah tegas: Pengurus Wilayah GenBI Maluku dan Pengurus Komisariat di tiap kampus mitra. Kegiatan operasional dijalankan melalui lima divisi kanonis: Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup.',
    },
    {
      question: 'Apakah proses seleksi Beasiswa Bank Indonesia memungut biaya?',
      answer:
        'Seluruh tahapan seleksi Bantuan Pendidikan Bank Indonesia tidak dipungut biaya apa pun (gratis). Waspadai segala bentuk penipuan yang mengatasnamakan pengurus GenBI atau Bank Indonesia.',
    },
  ],
};

// ============================================================================
// PARTNERS & COLLABORATION (PRD v1.2 Section 5)
// ============================================================================

export const INITIAL_PARTNERS: PartnerItem[] = [
  {
    id: 'part-bi',
    name: 'Kantor Perwakilan Bank Indonesia Provinsi Maluku',
    collaborationType: 'Pembina Utama & Fasilitator Program',
    summary:
      'Pembinaan kapasitas kepemimpinan anggota, edukasi kebanksentralan, Cinta Bangga Paham Rupiah, dan perluasan ekosistem QRIS di Maluku.',
    period: 'Berkelanjutan',
    verifiedPermission: true,
    logoKey: 'bi',
  },
  {
    id: 'part-unpatti',
    name: 'Universitas Pattimura',
    collaborationType: 'Perguruan Tinggi Mitra Komisariat',
    summary:
      'Penyelenggaraan seleksi administratif bantuan pendidikan, pengelolaan fasilitas BI Corner, dan pembinaan Komisariat Universitas Pattimura.',
    period: 'Periode 2026–2027',
    verifiedPermission: true,
    logoKey: 'unpatti',
  },
  {
    id: 'part-ukim',
    name: 'Universitas Kristen Indonesia Maluku (UKIM)',
    collaborationType: 'Perguruan Tinggi Mitra Komisariat',
    summary:
      'Penyelenggaraan seleksi administratif bantuan pendidikan, pengelolaan fasilitas BI Corner, dan pembinaan Komisariat UKIM.',
    period: 'Periode 2026–2027',
    verifiedPermission: true,
    logoKey: 'ukim',
  },
  {
    id: 'part-uin',
    name: 'UIN A. M. Sangadji',
    collaborationType: 'Perguruan Tinggi Mitra Komisariat',
    summary:
      'Penyelenggaraan seleksi administratif bantuan pendidikan, pengelolaan fasilitas BI Corner, dan pembinaan Komisariat UIN A. M. Sangadji.',
    period: 'Periode 2026–2027',
    verifiedPermission: true,
    logoKey: 'uin',
  },
];

export const INITIAL_CONTACTS: ContactSubmission[] = [
  {
    id: 'msg-1',
    senderName: 'Bapak Hendra Wattimury',
    email: 'hendra.wattimury@sekolahpesisir.sch.id',
    category: 'Undangan Kegiatan',
    subject: 'Permohonan Kunjungan Edukasi CBP Rupiah di Sekolah Pesisir Ambon',
    message:
      'Salam hangat pengurus GenBI Maluku. Kami mengundang tim Divisi Pendidikan untuk mengisi sesi literasi keuangan bagi siswa kami pada bulan November mendatang.',
    createdAt: '22 Oktober 2026',
    status: 'Ditindaklanjuti',
  },
  {
    id: 'msg-2',
    senderName: 'Komunitas Pemuda Pesisir Teluk Ambon',
    email: 'pemudapesisir.ambon@example.org',
    category: 'Kemitraan & Kolaborasi',
    subject: 'Kolaborasi Penanaman Bakau & Edukasi Sampah Plastik',
    message:
      'Kami ingin menjajaki kolaborasi bersama Divisi Lingkungan Hidup GenBI Maluku untuk kegiatan konservasi bakau pada akhir pekan bulan depan.',
    createdAt: '24 Oktober 2026',
    status: 'Baru',
  },
];

export const INITIAL_NEWSLETTER_SUBSCRIBERS: NewsletterSubscriber[] = [
  {
    id: 'sub-1',
    email: 'martha.latuputty@student.unpatti.ac.id',
    subscribedAt: '2026-10-14',
    source: 'Footer Situs Resmi',
    status: 'Terverifikasi',
    notes: 'Halaman: /#bantuan-pendidikan',
  },
  {
    id: 'sub-2',
    email: 'rizky.ohorella@uinamsangadji.ac.id',
    subscribedAt: '2026-10-19',
    source: 'Footer Situs Resmi',
    status: 'Baru',
    notes: 'Halaman: /berita',
  },
  {
    id: 'sub-3',
    email: 'claudia.sopaheluwakan@ukim.ac.id',
    subscribedAt: '2026-10-22',
    source: 'Footer Situs Resmi',
    status: 'Terverifikasi',
    notes: 'Halaman: /program',
  },
  {
    id: 'sub-4',
    email: 'komunitas.pesisir.ambon@example.org',
    subscribedAt: '2026-10-24',
    source: 'Footer Situs Resmi',
    status: 'Baru',
    notes: 'Halaman: /',
  },
  {
    id: 'sub-5',
    email: 'alumni.genbi.2024@example.org',
    subscribedAt: '2026-10-11',
    source: 'Footer Situs Resmi',
    status: 'Berhenti',
    notes: 'Halaman: /tentang',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    actor: 'Rivaldo Wattimena',
    role: 'Super Admin',
    action: 'Mempublikasikan Artikel',
    targetEntity: 'Posts',
    targetTitle:
      'GenBI Mengajar ke Desa Pesisir: Edukasi CBP Rupiah untuk Siswa SD di Pulau Ambon',
    timestamp: '18 Oktober 2026 · 09:30 WIT',
  },
  {
    id: 'log-2',
    actor: 'Gracia Lekatompessy',
    role: 'Admin Konten',
    action: 'Memperbarui Informasi Tenggat Beasiswa',
    targetEntity: 'Scholarship',
    targetTitle: 'Informasi Bantuan Pendidikan (Beasiswa) Bank Indonesia Wilayah Maluku',
    timestamp: '19 Oktober 2026 · 16:05 WIT',
  },
  {
    id: 'log-3',
    actor: 'Reynaldi Tahapary',
    role: 'Editor',
    action: 'Menambahkan Agenda Kegiatan',
    targetEntity: 'Events',
    targetTitle: 'Sosialisasi Informasi & Klinik Motivation Letter Beasiswa BI',
    timestamp: '21 Oktober 2026 · 11:20 WIT',
  },
];

export interface ArticleShareLinks {
  whatsapp: string;
  instagram: string;
  linkedin: string;
}

export function buildArticleShareLinks(
  articleTitle: string,
  articleUrl: string
): ArticleShareLinks {
  const cleanTitle = articleTitle.trim();
  const cleanUrl = articleUrl.trim();
  const whatsappPayload = cleanTitle ? `${cleanTitle} — ${cleanUrl}` : cleanUrl;

  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(whatsappPayload)}`,
    instagram: 'https://www.instagram.com/',
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(cleanUrl)}`,
  };
}

export interface GalleryBentoLayout {
  spanClasses: string;
  isFeatured: boolean;
}

export function getGalleryBentoLayout(
  index: number,
  total: number
): GalleryBentoLayout {
  const tabletColSpan =
    total <= 1
      ? 'md:col-span-12'
      : total % 2 === 1 && index === 0
        ? 'md:col-span-12'
        : 'md:col-span-6';

  if (total <= 1) {
    return {
      spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-8 lg:col-start-3 lg:row-span-2`,
      isFeatured: true,
    };
  }

  if (total === 2) {
    return index === 0
      ? {
          spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
          isFeatured: true,
        }
      : {
          spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-2`,
          isFeatured: false,
        };
  }

  if (total === 3) {
    if (index === 0) {
      return {
        spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
        isFeatured: true,
      };
    }
    return {
      spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-1`,
      isFeatured: false,
    };
  }

  if (total === 4) {
    const map: GalleryBentoLayout[] = [
      {
        spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
        isFeatured: true,
      },
      {
        spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-2`,
        isFeatured: false,
      },
      {
        spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-2`,
        isFeatured: false,
      },
      {
        spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
        isFeatured: true,
      },
    ];
    return map[index];
  }

  const remainder = total % 3;
  const fullClusterCutoff = total - remainder;

  if (index >= fullClusterCutoff) {
    if (remainder === 1) {
      return {
        spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-12 lg:row-span-1`,
        isFeatured: true,
      };
    }
    return {
      spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-6 lg:row-span-1`,
      isFeatured: false,
    };
  }

  const clusterIndex = Math.floor(index / 3);
  const posInCluster = index % 3;

  if (clusterIndex % 2 === 0) {
    if (posInCluster === 0) {
      return {
        spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
        isFeatured: true,
      };
    }
    return {
      spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-1`,
      isFeatured: false,
    };
  }

  if (posInCluster === 1) {
    return {
      spanClasses: `sm:col-span-2 ${tabletColSpan} lg:col-span-7 lg:row-span-2`,
      isFeatured: true,
    };
  }
  return {
    spanClasses: `sm:col-span-1 ${tabletColSpan} lg:col-span-5 lg:row-span-1`,
    isFeatured: false,
  };
}

const CANONICAL_GALLERY_CATEGORY_ORDER: string[] = [
  'Pendidikan',
  'Kewirausahaan',
  'Lingkungan Hidup',
  'Kominfo',
  'Kreativitas dan Seni',
  'Sosial',
  'Kebanksentralan',
  'Pengumuman',
];

export function getGalleryCategories(albums: GalleryAlbum[]): string[] {
  const unique = new Set<string>();
  for (const album of albums) {
    if (album.category) unique.add(album.category);
  }
  const sorted = Array.from(unique).sort((a, b) => {
    const idxA = CANONICAL_GALLERY_CATEGORY_ORDER.indexOf(a);
    const idxB = CANONICAL_GALLERY_CATEGORY_ORDER.indexOf(b);
    const rankA = idxA === -1 ? 999 : idxA;
    const rankB = idxB === -1 ? 999 : idxB;
    if (rankA !== rankB) return rankA - rankB;
    return a.localeCompare(b, 'id');
  });
  return ['Semua', ...sorted];
}

export function filterGalleryAlbums(
  albums: GalleryAlbum[],
  options: {
    mediaType?: 'Semua' | 'Photo' | 'Video';
    category?: string;
  } = {}
): GalleryAlbum[] {
  const mediaType = options.mediaType ?? 'Semua';
  const category = options.category ?? 'Semua';

  return albums.filter((album) => {
    if (category !== 'Semua' && album.category !== category) {
      return false;
    }
    if (mediaType !== 'Semua') {
      const hasMatchingMedia = album.items.some((item) => item.mediaType === mediaType);
      if (!hasMatchingMedia) return false;
    }
    return true;
  });
}

export interface PageTransitionPreset {
  initial: { opacity: number; y: number };
  animate: {
    opacity: number;
    y: number;
    transition: {
      duration: number;
      ease: [number, number, number, number];
    };
  };
  exit: {
    opacity: number;
    y: number;
    transition: {
      duration: number;
      ease: [number, number, number, number];
    };
  };
}

export function getPageTransitionPreset(
  prefersReducedMotion = false
): PageTransitionPreset {
  if (prefersReducedMotion) {
    return {
      initial: { opacity: 0, y: 0 },
      animate: {
        opacity: 1,
        y: 0,
        transition: {
          duration: 0.01,
          ease: [0, 0, 1, 1],
        },
      },
      exit: {
        opacity: 0,
        y: 0,
        transition: {
          duration: 0.01,
          ease: [0, 0, 1, 1],
        },
      },
    };
  }

  return {
    initial: { opacity: 0, y: 12 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.35,
        ease: [0.22, 1, 0.36, 1],
      },
    },
    exit: {
      opacity: 0,
      y: -8,
      transition: {
        duration: 0.18,
        ease: [0.4, 0, 1, 1],
      },
    },
  };
}

export function normalizeSubscriberEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateNewsletterSubscription(
  email: string,
  existingSubscribers: NewsletterSubscriber[]
): {
  valid: boolean;
  normalizedEmail?: string;
  error?: string;
  duplicate?: boolean;
} {
  const emailCheck = validateEmailFormat(email);
  if (!emailCheck.valid) {
    return {
      valid: false,
      error: emailCheck.error || 'Format alamat email tidak valid.',
    };
  }

  const normalized = normalizeSubscriberEmail(email);
  const alreadyExists = existingSubscribers.some(
    (sub) => normalizeSubscriberEmail(sub.email) === normalized
  );
  if (alreadyExists) {
    return {
      valid: false,
      normalizedEmail: normalized,
      duplicate: true,
      error: 'Alamat email ini sudah terdaftar pada buletin GenBI Maluku.',
    };
  }

  return {
    valid: true,
    normalizedEmail: normalized,
  };
}

export function filterNewsletterSubscribers(
  subscribers: NewsletterSubscriber[],
  options: {
    searchQuery?: string;
    status?: 'Semua' | NewsletterSubscriberStatus;
  } = {}
): NewsletterSubscriber[] {
  const statusFilter = options.status ?? 'Semua';
  const q = (options.searchQuery ?? '').trim().toLowerCase();

  return subscribers
    .filter((sub) => (statusFilter === 'Semua' ? true : sub.status === statusFilter))
    .filter((sub) => {
      if (!q) return true;
      return (
        sub.email.toLowerCase().includes(q) ||
        sub.source.toLowerCase().includes(q) ||
        (sub.notes && sub.notes.toLowerCase().includes(q))
      );
    });
}

export function sanitizeCsvCell(value: string): string {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildNewsletterCsvContent(
  subscribers: NewsletterSubscriber[]
): string {
  const header = [
    'Email',
    'Status Tinjau',
    'Tanggal Daftar',
    'Sumber Pendaftaran',
    'Catatan',
  ]
    .map(sanitizeCsvCell)
    .join(',');

  const rows = subscribers.map((sub) =>
    [
      sub.email,
      sub.status,
      sub.subscribedAt,
      sub.source,
      sub.notes || '-',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

export const LAZY_IMAGE_ROOT_MARGIN = '200px 0px';
export const LAZY_IMAGE_THRESHOLD = 0.01;

export function getLazyImageObserverOptions(
  rootMargin = LAZY_IMAGE_ROOT_MARGIN
): IntersectionObserverInit {
  return {
    root: null,
    rootMargin,
    threshold: LAZY_IMAGE_THRESHOLD,
  };
}

export function shouldEagerLoadImage(
  loading: 'lazy' | 'eager' = 'lazy',
  supportsIntersectionObserver = true
): boolean {
  return loading === 'eager' || !supportsIntersectionObserver;
}

export const DIVISION_VISUAL_THEME_MAP: Record<CanonicalDivisionName, VisualTheme> = {
  Pendidikan: 'coastal',
  Kewirausahaan: 'qris',
  'Kreativitas dan Seni': 'cultural',
  Kominfo: 'leadership',
  'Lingkungan Hidup': 'mangrove',
};

export function resolveDivisionFeaturedVisual(
  divisionName: CanonicalDivisionName,
  programs: ProgramItem[],
  posts: PostItem[] = []
): {
  program: ProgramItem | undefined;
  imageTheme: VisualTheme;
  imageUrl?: string;
  altText: string;
} {
  const activeDivisionPrograms = programs.filter(
    (p) => p.divisionName === divisionName && p.status === 'Active'
  );
  const featuredProgram =
    activeDivisionPrograms.find((p) => p.featured) || activeDivisionPrograms[0];

  const matchingPost = posts.find(
    (post) => post.status === 'Published' && post.category === divisionName
  );

  const imageTheme: VisualTheme =
    featuredProgram?.imageTheme ||
    matchingPost?.imageTheme ||
    DIVISION_VISUAL_THEME_MAP[divisionName] ||
    'leadership';

  const imageUrl = featuredProgram?.imageUrl || matchingPost?.imageUrl;

  const altText = featuredProgram
    ? `Dokumentasi program unggulan ${featuredProgram.title} oleh Divisi ${divisionName} GenBI Maluku`
    : `Dokumentasi kegiatan Divisi ${divisionName} GenBI Maluku`;

  return {
    program: featuredProgram,
    imageTheme,
    imageUrl,
    altText,
  };
}

