export type EditorialStatus =
  | 'Draft'
  | 'In Review'
  | 'Scheduled'
  | 'Published'
  | 'Archived'
  | 'Rejected';

/**
 * Five Canonical Divisions per PRD v1.2 Section 4 & Section 9
 */
export type CanonicalDivisionName =
  | 'Pendidikan'
  | 'Kewirausahaan'
  | 'Kreativitas dan Seni'
  | 'Kominfo'
  | 'Lingkungan Hidup';

export type CategoryBadge =
  | CanonicalDivisionName
  | 'Sosial'
  | 'Pengumuman'
  | 'Kebanksentralan';

/**
 * Current Official Partner Campuses per PRD v1.2 Section 4 & 15:
 * Universitas Pattimura, UKIM, and UIN A. M. Sangadji (NOT IAIN Ambon).
 */
export type KomisariatCampus =
  | 'Universitas Pattimura'
  | 'UKIM'
  | 'UIN A. M. Sangadji';

export type OrganizationScope = 'wilayah' | 'komisariat';

export interface DivisionItem {
  id: string;
  code: 'EDU' | 'ENT' | 'ART' | 'COM' | 'ENV';
  name: CanonicalDivisionName;
  order: number;
  summary: string;
  active: boolean;
}

export interface SocialChannel {
  platform: 'Gmail' | 'Instagram' | 'YouTube';
  handle: string;
  url: string | null;
}

export interface OrganizationUnit {
  id: string;
  scope: OrganizationScope;
  name: string;
  description: string;
  parentUnitId: string | null;
  campus: KomisariatCampus | null;
  period: string;
  jargon?: string;
  publicContactHandle: string;
  verifiedHandleUrl: string | null;
  socialChannels: SocialChannel[];
  active: boolean;
  structureReady: boolean;
}

export type AdminRole =
  | 'Super Admin'
  | 'Admin Konten'
  | 'Editor'
  | 'Author'
  | 'Media Manager'
  | 'Event Coordinator'
  | 'Viewer/Auditor';

export type VisualTheme =
  | 'coastal'
  | 'qris'
  | 'mangrove'
  | 'leadership'
  | 'scholarship'
  | 'cultural';

export type OfficerPortraitKey =
  | 'ketua-pria'
  | 'sekretaris-wanita'
  | 'bendahara-hijab'
  | 'koord-wanita'
  | 'koord-pria';

export interface PostItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string[];
  category: CategoryBadge;
  divisionId?: string;
  author: string;
  authorRole: string;
  publishedAt: string; // YYYY-MM-DD
  readTimeMinutes: number;
  status: EditorialStatus;
  featured: boolean;
  unitId: string; // e.g., 'unit-wilayah', 'unit-unpatti', 'unit-ukim', 'unit-uin'
  unitLabel: string;
  imageCaption: string;
  imageTheme: VisualTheme;
  imageUrl?: string;
}

export interface ProgramItem {
  id: string;
  title: string;
  slug: string;
  divisionId: string;
  divisionName: CanonicalDivisionName;
  additionalThemes: string[];
  summary: string;
  objective: string;
  impactMetric: string;
  impactPeriod: string;
  verifiedImpact: boolean;
  executingUnit: string;
  status: 'Active' | 'Archived';
  featured: boolean;
  imageTheme?: VisualTheme;
  imageUrl?: string;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  date: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  timeRange: string;
  location: string;
  organizerUnit: string;
  divisionName: CanonicalDivisionName;
  category: CategoryBadge;
  registrationOpen: boolean;
  registrationUrl: string;
  summary: string;
  documentationAlbumId?: string;
  status: EditorialStatus;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  mediaType: 'Photo' | 'Video';
  durationOrResolution: string;
  visualTheme: 'coastal' | 'qris' | 'mangrove' | 'leadership' | 'cultural';
  imageUrl?: string;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  category: CategoryBadge;
  date: string; // YYYY-MM-DD
  location: string;
  photographer: string;
  description: string;
  visualTheme: 'coastal' | 'qris' | 'mangrove' | 'leadership' | 'cultural';
  items: GalleryItem[];
  featured?: boolean;
  usedByPostSlug?: string;
}

export interface MemberOfficer {
  id: string;
  unitId: string;
  scope: OrganizationScope;
  unitName: string;
  campus: KomisariatCampus | null;
  name: string;
  role: string;
  divisionId?: string;
  divisionName?: CanonicalDivisionName | 'Pengurus Inti';
  major: string;
  period: string;
  bio: string;
  photoConsent: boolean;
  portraitKey?: OfficerPortraitKey;
  photoUrl?: string;
}

export interface ScholarshipAnnouncement {
  id: string;
  batchTitle: string;
  period: string;
  startsAt: string; // YYYY-MM-DD
  endsAt: string; // YYYY-MM-DD
  status: EditorialStatus;
  quotaInfo: string;
  officialPortalUrl: string;
  linkVerificationSource: string;
  announcementSummary: string;
  eligibleCampuses: KomisariatCampus[];
  requirements: string[];
  requiredDocuments: string[];
  stages: {
    stepNumber: string;
    title: string;
    dateRange: string;
    description: string;
  }[];
  faqs: {
    question: string;
    answer: string;
  }[];
}

export interface ContactSubmission {
  id: string;
  senderName: string;
  email: string;
  category:
    | 'Informasi Beasiswa'
    | 'Kemitraan & Kolaborasi'
    | 'Undangan Kegiatan'
    | 'Komisariat Kampus'
    | 'Permohonan Hapus Data'
    | 'Lainnya';
  subject: string;
  message: string;
  createdAt: string;
  status: 'Baru' | 'Ditindaklanjuti' | 'Diarsipkan';
}

export type NewsletterSubscriberStatus = 'Baru' | 'Terverifikasi' | 'Berhenti';

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string; // YYYY-MM-DD
  source: string;
  status: NewsletterSubscriberStatus;
  notes?: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: AdminRole;
  action: string;
  targetEntity: string;
  targetTitle: string;
  timestamp: string;
}

export interface ImpactStat {
  id: string;
  label: string;
  value: string;
  period: string;
  source: string;
  verified: boolean;
}

export type PartnerLogoKey = 'bi' | 'unpatti' | 'ukim' | 'uin';

export interface PartnerItem {
  id: string;
  name: string;
  collaborationType: string;
  summary: string;
  period: string;
  verifiedPermission: boolean;
  logoKey: PartnerLogoKey;
  logoUrl?: string;
}

export type RoutePath =
  | '/'
  | '/tentang'
  | '/program'
  | `/program/${string}`
  | '/berita'
  | `/berita/${string}`
  | '/galeri'
  | '/privasi'
  | '/admin'
  | string;
