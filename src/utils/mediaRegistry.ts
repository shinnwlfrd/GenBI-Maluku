// NOTE: the original JPGs live in src/assets/images/ as the archival source
// copies, but they are intentionally NOT imported here — every image is
// served from Cloudinary (see resolveMedia below), so they cost nothing in
// the production bundle. Re-upload from that folder if the cloud ever changes.
import {
  MemberOfficer,
  OfficerPortraitKey,
  PartnerItem,
  PartnerLogoKey,
  PostItem,
  VisualTheme,
} from '../types';

/**
 * Cloudinary delivery base for all site images. Override with
 * VITE_MEDIA_BASE_URL (no trailing slash) if the cloud ever changes; the
 * default is the production cloud, verified live. File-level overrides
 * (post.imageUrl, member.photoUrl, partner.logoUrl) still take precedence —
 * see the get*Url helpers at the bottom.
 */
const MEDIA_BASE =
  (import.meta.env.VITE_MEDIA_BASE_URL as string | undefined) ||
  'https://res.cloudinary.com/hx0nvgca/image/upload';

function resolveMedia(fileName: string): string {
  // Absolute-site paths (leading '/') bypass the CDN base: used for the
  // locally processed officer cutouts in public/officers/ until they are
  // re-uploaded to Cloudinary after the next manual Photoshop pass.
  if (fileName.startsWith('/')) return fileName;
  // f_auto,q_auto: Cloudinary negotiates WebP/AVIF + auto quality per client,
  // which typically cuts photo payloads further with zero markup changes.
  // Only applies when the base is the Cloudinary delivery URL (the default);
  // a custom base (mirror/CDN) is used verbatim.
  if (MEDIA_BASE.includes('res.cloudinary.com')) {
    return `${MEDIA_BASE}/f_auto,q_auto/${fileName}`;
  }
  return `${MEDIA_BASE}/${fileName}`;
}

export type GenbiRoleVisualKey =
  | 'frontliners'
  | 'agent-of-changes'
  | 'future-leaders';

export const ROLE_ILLUSTRATION_BY_KEY: Record<GenbiRoleVisualKey, string> = {
  frontliners: resolveMedia('peran_frontliners_1795583020975.jpg'),
  'agent-of-changes': resolveMedia('peran_agent_of_changes_1795583022079.jpg'),
  'future-leaders': resolveMedia('peran_future_leaders_1795583021866.jpg'),
};

export const NEWS_IMAGE_BY_THEME: Record<VisualTheme, string> = {
  coastal: resolveMedia('berita_cbp_pesisir_1794794987580.jpg'),
  qris: resolveMedia('berita_qris_umkm_1794794986531.jpg'),
  mangrove: resolveMedia('berita_mangrove_teluk_1794794988697.jpg'),
  scholarship: resolveMedia('berita_sosialisasi_beasiswa_1794794988596.jpg'),
  cultural: resolveMedia('berita_seni_budaya_1794794989179.jpg'),
  leadership: resolveMedia('berita_rapat_redaksi_1794794989467.jpg'),
};

function createSvgBlurDataUrl(
  baseHex: string,
  accentA: string,
  accentB: string,
  highlightHex: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"><rect width="16" height="10" fill="${baseHex}"/><circle cx="4" cy="3" r="5" fill="${accentA}" fill-opacity="0.72"/><circle cx="12" cy="7" r="5.5" fill="${accentB}" fill-opacity="0.68"/><circle cx="13" cy="2" r="3" fill="${highlightHex}" fill-opacity="0.45"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_BLUR_DATA_URL = createSvgBlurDataUrl(
  '#01378F',
  '#C00000',
  '#0040A0',
  '#D4A017'
);

export const THEME_BLUR_PLACEHOLDER_BY_THEME: Record<VisualTheme, string> = {
  coastal: createSvgBlurDataUrl('#01378F', '#0040A0', '#C00000', '#D4A017'),
  qris: createSvgBlurDataUrl('#C00000', '#9E0000', '#D4A017', '#F1EDE6'),
  mangrove: createSvgBlurDataUrl('#0040A0', '#01378F', '#0040A0', '#E3EBFA'),
  scholarship: createSvgBlurDataUrl('#01378F', '#C00000', '#0040A0', '#D4A017'),
  cultural: createSvgBlurDataUrl('#9E0000', '#C00000', '#01378F', '#D4A017'),
  leadership: createSvgBlurDataUrl('#01378F', '#0040A0', '#C00000', '#F1EDE6'),
};

export function getThemeBlurDataUrl(theme?: VisualTheme): string {
  if (!theme) return DEFAULT_BLUR_DATA_URL;
  return THEME_BLUR_PLACEHOLDER_BY_THEME[theme] || DEFAULT_BLUR_DATA_URL;
}

// Core-officer portraits were regenerated as painted character-select style
// busts (ChatGPT, MK Shaolin Monks reference) and cut out with Rembg +
// BiRefNet (wakil: native transparent PNG from ChatGPT), served from
// Cloudinary (masters in src/assets/images/mk/).
// Note: 'koord-pria' now maps to the Wakil Ketua Umum portrait, because the
// seed data assigns that key to him; other officers sharing the key reuse it
// (same shared-portrait behavior as before). Replace with real photos before
// any public launch: set each member's photoUrl in the admin panel instead.
// Potret anggota memakai berkas lokal terkompresi (480px WebP, public/officers/)
// yang dibuat dari master PNG di src/assets/images/mk/ agar daftar panjang
// anggota tetap ringan; resolveMedia melewatkan path berawalan '/'.
export const OFFICER_PORTRAIT_BY_KEY: Record<OfficerPortraitKey, string> = {
  'ketua-pria': resolveMedia('/officers/ketua-pria.webp'),
  'sekretaris-wanita': resolveMedia('/officers/sekretaris-wanita.webp'),
  'bendahara-hijab': resolveMedia('/officers/bendahara-hijab.webp'),
  'koord-wanita': resolveMedia('/officers/koord-wanita.webp'),
  'koord-pria': resolveMedia('/officers/koord-pria.webp'),
};

export const PARTNER_LOGO_BY_KEY: Record<PartnerLogoKey, string> = {
  bi: resolveMedia('logo_bank_indonesia_1795220215548.jpg'),
  unpatti: resolveMedia('logo_unpatti_1795220214782.jpg'),
  ukim: resolveMedia('logo_ukim_1795220215307.jpg'),
  uin: resolveMedia('logo_uin_sangadji_1795220226006.jpg'),
};

export function getThemeImageUrl(theme: VisualTheme, overrideUrl?: string): string {
  if (overrideUrl && overrideUrl.trim().length > 0) {
    return overrideUrl.trim();
  }
  return NEWS_IMAGE_BY_THEME[theme] || NEWS_IMAGE_BY_THEME.leadership;
}

export function getPostImageUrl(post: Pick<PostItem, 'imageTheme' | 'imageUrl'>): string {
  return getThemeImageUrl(post.imageTheme, post.imageUrl);
}

export function getPartnerLogoUrl(
  partner: Pick<PartnerItem, 'logoKey' | 'logoUrl'>
): string {
  if (partner.logoUrl && partner.logoUrl.trim().length > 0) {
    return partner.logoUrl.trim();
  }
  return PARTNER_LOGO_BY_KEY[partner.logoKey] || PARTNER_LOGO_BY_KEY.bi;
}

export function getExplicitOfficerImageUrl(
  member: Pick<MemberOfficer, 'photoUrl' | 'portraitKey'>
): string | undefined {
  const photoUrl = member.photoUrl?.trim();
  if (photoUrl) return photoUrl;
  if (member.portraitKey && OFFICER_PORTRAIT_BY_KEY[member.portraitKey]) {
    return OFFICER_PORTRAIT_BY_KEY[member.portraitKey];
  }
  return undefined;
}

export function getOfficerImageUrl(
  member: Pick<MemberOfficer, 'photoUrl' | 'portraitKey' | 'id'>
): string {
  const explicit = getExplicitOfficerImageUrl(member);
  if (explicit) return explicit;
  const fallbackKeys: OfficerPortraitKey[] = [
    'ketua-pria',
    'sekretaris-wanita',
    'bendahara-hijab',
    'koord-wanita',
    'koord-pria',
  ];
  const hash = member.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return OFFICER_PORTRAIT_BY_KEY[fallbackKeys[hash % fallbackKeys.length]];
}
