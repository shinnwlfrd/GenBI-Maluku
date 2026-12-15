import {
  DivisionItem,
  EventItem,
  GalleryAlbum,
  MemberOfficer,
  OrganizationUnit,
  PostItem,
  ProgramItem,
  ScholarshipAnnouncement,
  VisualTheme,
} from '../types';
import { getPublicEvents, getPublicPosts } from './cmsLogic';

export const SITE_NAME = 'GenBI Maluku';
export const SITE_FULL_NAME = 'Generasi Baru Indonesia (GenBI) Wilayah Maluku';
export const DEFAULT_OG_IMAGE_PATH = '/og-genbi-maluku.jpg';

export interface ArticleMetaTags {
  publishedTime: string;
  section: string;
  author: string;
}

export interface PageSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogSiteName: string;
  ogLocale: string;
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
  ogImage: string;
  ogImageAlt: string;
  twitterCard: 'summary_large_image' | 'summary';
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  twitterImageAlt: string;
  article?: ArticleMetaTags;
  structuredData: Record<string, unknown>;
}

export interface BuildSeoInput {
  pathname: string;
  origin: string;
  posts: PostItem[];
  programs: ProgramItem[];
  divisions: DivisionItem[];
  events: EventItem[];
  gallery: GalleryAlbum[];
  orgUnits: OrganizationUnit[];
  members: MemberOfficer[];
  scholarship: ScholarshipAnnouncement;
  referenceDate: string;
  resolveImageUrl?: (theme: VisualTheme, overrideUrl?: string) => string;
}

export function normalizePathname(rawPathname: string): string {
  if (!rawPathname || rawPathname === '/') return '/';
  const cleaned = rawPathname.split('#')[0].split('?')[0].replace(/\/+$/, '');
  return cleaned.startsWith('/') ? cleaned || '/' : `/${cleaned}`;
}

export function resolveAbsoluteUrl(pathOrUrl: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (!pathOrUrl) return `${cleanOrigin}/`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${cleanOrigin}${normalizedPath}`;
}

export function truncateDescription(text: string, maxLength = 158): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\s]+$/, '')}…`;
}

function buildOrganizationNode(
  origin: string,
  orgUnits: OrganizationUnit[],
  defaultImageUrl: string
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const komisariatNodes = orgUnits
    .filter((u) => u.active && u.scope === 'komisariat')
    .map((unit) => ({
      '@type': 'Organization',
      name: unit.name,
      description: unit.description,
      ...(unit.campus ? { location: { '@type': 'Place', name: unit.campus } } : {}),
    }));

  return {
    '@type': 'Organization',
    '@id': `${cleanOrigin}/#organization`,
    name: SITE_NAME,
    alternateName: SITE_FULL_NAME,
    url: `${cleanOrigin}/`,
    logo: {
      '@type': 'ImageObject',
      url: defaultImageUrl,
    },
    description:
      'Komunitas penerima Bantuan Pendidikan Bank Indonesia Wilayah Maluku sebagai Frontliners, Agent of Changes, dan Future Leaders di Provinsi Maluku.',
    parentOrganization: {
      '@type': 'GovernmentOrganization',
      name: 'Kantor Perwakilan Bank Indonesia Provinsi Maluku',
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Provinsi Maluku, Indonesia',
    },
    ...(komisariatNodes.length > 0 ? { subOrganization: komisariatNodes } : {}),
  };
}

function buildBreadcrumbList(
  origin: string,
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: resolveAbsoluteUrl(item.path, origin),
    })),
  };
}

/**
 * Generates page-specific Open Graph tags, Twitter Cards, canonical URL,
 * robots directives, and Schema.org JSON-LD (@graph) for every GenBI Maluku route.
 */
export function buildPageSeoMetadata(input: BuildSeoInput): PageSeoMetadata {
  const {
    origin,
    posts,
    programs,
    divisions,
    events,
    gallery,
    orgUnits,
    members,
    scholarship,
    referenceDate,
    resolveImageUrl,
  } = input;

  const pathname = normalizePathname(input.pathname);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = resolveAbsoluteUrl(pathname, cleanOrigin);
  const organizationId = `${cleanOrigin}/#organization`;
  const websiteId = `${cleanOrigin}/#website`;

  const getThemeAbsImage = (theme: VisualTheme, overrideUrl?: string): string => {
    const resolved = resolveImageUrl
      ? resolveImageUrl(theme, overrideUrl)
      : overrideUrl || DEFAULT_OG_IMAGE_PATH;
    return resolveAbsoluteUrl(resolved, cleanOrigin);
  };

  const defaultOgImage = getThemeAbsImage('coastal');
  const organizationNode = buildOrganizationNode(cleanOrigin, orgUnits, defaultOgImage);

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: `${cleanOrigin}/`,
    name: SITE_NAME,
    alternateName: SITE_FULL_NAME,
    inLanguage: 'id-ID',
    publisher: { '@id': organizationId },
  };

  const makeMeta = (params: {
    title: string;
    description: string;
    robots?: string;
    ogType?: 'website' | 'article';
    ogImage?: string;
    ogImageAlt: string;
    article?: ArticleMetaTags;
    graph: Record<string, unknown>[];
  }): PageSeoMetadata => {
    const image = params.ogImage || defaultOgImage;
    return {
      title: params.title,
      description: params.description,
      canonicalUrl,
      robots: params.robots || 'index, follow',
      ogType: params.ogType || 'website',
      ogSiteName: SITE_NAME,
      ogLocale: 'id_ID',
      ogTitle: params.title,
      ogDescription: params.description,
      ogUrl: canonicalUrl,
      ogImage: image,
      ogImageAlt: params.ogImageAlt,
      twitterCard: 'summary_large_image',
      twitterTitle: params.title,
      twitterDescription: params.description,
      twitterImage: image,
      twitterImageAlt: params.ogImageAlt,
      article: params.article,
      structuredData: {
        '@context': 'https://schema.org',
        '@graph': params.graph,
      },
    };
  };

  // 1. HOME PAGE (/)
  if (pathname === '/') {
    const title = 'GenBI Maluku — Website Resmi Komunitas Penerima Beasiswa BI';
    const description =
      'Komunitas penerima Beasiswa Bank Indonesia Wilayah Maluku sebagai Frontliners, Agent of Changes, dan Future Leaders. Jelajahi program, berita, & agenda.';

    const graph: Record<string, unknown>[] = [
      organizationNode,
      websiteNode,
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: 'id-ID',
        isPartOf: { '@id': websiteId },
        about: { '@id': organizationId },
      },
    ];

    if (scholarship.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#bantuan-pendidikan-faq`,
        name: `FAQ ${scholarship.batchTitle}`,
        inLanguage: 'id-ID',
        mainEntity: scholarship.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return makeMeta({
      title,
      description,
      ogImage: getThemeAbsImage('coastal'),
      ogImageAlt:
        'Kegiatan edukasi Cinta, Bangga, Paham Rupiah GenBI Maluku bersama pelajar pesisir Provinsi Maluku',
      graph,
    });
  }

  // 2. ABOUT & OFFICERS PAGE (/tentang)
  if (pathname === '/tentang') {
    const title = 'Tentang GenBI Maluku — Profil & Pengurus Resmi';
    const description =
      'Kenali profil, peran Frontliners, Agent of Changes, Future Leaders, serta struktur pengurus wilayah dan komisariat Unpatti, UKIM, & UIN A. M. Sangadji.';

    const wilayahCoreMembers = members
      .filter((m) => m.scope === 'wilayah' && m.divisionName === 'Pengurus Inti')
      .map((m) => ({
        '@type': 'Person',
        name: m.name,
        jobTitle: m.role,
        affiliation: { '@id': organizationId },
      }));

    return makeMeta({
      title,
      description,
      ogImage: getThemeAbsImage('leadership'),
      ogImageAlt:
        'Struktur pengurus wilayah dan tiga komisariat kampus mitra GenBI Maluku',
      graph: [
        {
          ...organizationNode,
          ...(wilayahCoreMembers.length > 0 ? { member: wilayahCoreMembers } : {}),
        },
        websiteNode,
        {
          '@type': 'AboutPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
          mainEntity: { '@id': organizationId },
        },
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Tentang Kami', path: '/tentang' },
        ]),
      ],
    });
  }

  // 3. PROGRAMS & DIVISIONS PAGE (/program)
  if (pathname === '/program') {
    const title = 'Program Kerja 5 Divisi — GenBI Maluku Official';
    const description =
      'Jelajahi program kerja lima divisi GenBI Maluku: Pendidikan, Kewirausahaan, Kreativitas & Seni, Kominfo, serta Lingkungan Hidup untuk masyarakat kepulauan.';

    const activePrograms = programs.filter((p) => p.status === 'Active');

    return makeMeta({
      title,
      description,
      ogImage: getThemeAbsImage('qris'),
      ogImageAlt:
        'Program kerja lima divisi GenBI Maluku meliputi edukasi CBP Rupiah, UMKM QRIS, dan konservasi lingkungan',
      graph: [
        organizationNode,
        websiteNode,
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
          about: divisions.map((d) => ({
            '@type': 'Thing',
            name: `Divisi ${d.name}`,
            description: d.summary,
          })),
          mainEntity: {
            '@type': 'ItemList',
            name: 'Daftar Program Kerja Aktif GenBI Maluku',
            numberOfItems: activePrograms.length,
            itemListElement: activePrograms.map((prog, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              item: {
                '@type': 'CreativeWork',
                name: prog.title,
                description: prog.summary,
                genre: `Divisi ${prog.divisionName}`,
                creator: { '@id': organizationId },
              },
            })),
          },
        },
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Program Kerja', path: '/program' },
        ]),
      ],
    });
  }

  // 4. NEWS & EVENTS LISTING (/berita)
  if (pathname === '/berita') {
    const title = 'Berita & Agenda Kegiatan Resmi — GenBI Maluku';
    const description =
      'Baca laporan kegiatan literasi Rupiah, edukasi QRIS, pengabdian pesisir, serta jadwal agenda terbaru GenBI Maluku bersama mitra kelembagaan di Maluku.';

    const publicPosts = getPublicPosts(posts);
    const upcomingEvents = getPublicEvents(events, {
      referenceDate,
      onlyUpcoming: true,
    });
    const leadPost = publicPosts[0];
    const leadImage = leadPost
      ? getThemeAbsImage(leadPost.imageTheme, leadPost.imageUrl)
      : getThemeAbsImage('coastal');

    const eventNodes = upcomingEvents.map((evt) => ({
      '@type': 'Event',
      name: evt.title,
      description: evt.summary,
      startDate: evt.date,
      endDate: evt.endDate || evt.date,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: evt.location.toLowerCase().includes('daring')
        ? 'https://schema.org/MixedEventAttendanceMode'
        : 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: evt.location,
        address: {
          '@type': 'PostalAddress',
          addressRegion: 'Maluku',
          addressCountry: 'ID',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: evt.organizerUnit || SITE_NAME,
        url: `${cleanOrigin}/`,
      },
    }));

    return makeMeta({
      title,
      description,
      ogImage: leadImage,
      ogImageAlt:
        leadPost?.imageCaption ||
        'Berita terbaru dan kalender agenda kegiatan komunitas GenBI Maluku',
      graph: [
        organizationNode,
        websiteNode,
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
          mainEntity: {
            '@type': 'ItemList',
            name: 'Publikasi Berita Resmi GenBI Maluku',
            numberOfItems: publicPosts.length,
            itemListElement: publicPosts.map((post, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: resolveAbsoluteUrl(`/berita/${post.slug}`, cleanOrigin),
              name: post.title,
            })),
          },
        },
        ...eventNodes,
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Berita & Kegiatan', path: '/berita' },
        ]),
      ],
    });
  }

  // 5. NEWS ARTICLE DETAIL (/berita/:slug)
  if (pathname.startsWith('/berita/')) {
    const slug = pathname.slice('/berita/'.length);
    const article = getPublicPosts(posts).find((p) => p.slug === slug);

    if (article) {
      const title = `${article.title} — GenBI Maluku`;
      const description = truncateDescription(article.summary, 158);
      const articleImage = getThemeAbsImage(article.imageTheme, article.imageUrl);
      const wordCount = article.content
        .join(' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;

      return makeMeta({
        title,
        description,
        ogType: 'article',
        ogImage: articleImage,
        ogImageAlt: article.imageCaption || article.title,
        article: {
          publishedTime: article.publishedAt,
          section: article.category,
          author: article.author,
        },
        graph: [
          organizationNode,
          websiteNode,
          {
            '@type': 'NewsArticle',
            '@id': `${canonicalUrl}#article`,
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonicalUrl,
            },
            headline: article.title,
            description,
            image: [articleImage],
            datePublished: article.publishedAt,
            dateModified: article.publishedAt,
            articleSection: article.category,
            inLanguage: 'id-ID',
            wordCount,
            author: {
              '@type': 'Person',
              name: article.author,
              jobTitle: article.authorRole,
            },
            publisher: { '@id': organizationId },
            isPartOf: { '@id': websiteId },
          },
          buildBreadcrumbList(cleanOrigin, [
            { name: 'Beranda', path: '/' },
            { name: 'Berita & Kegiatan', path: '/berita' },
            { name: article.title, path: `/berita/${article.slug}` },
          ]),
        ],
      });
    }

    return makeMeta({
      title: 'Berita Tidak Ditemukan — GenBI Maluku',
      description:
        'Artikel berita GenBI Maluku yang Anda cari tidak tersedia atau telah diarsipkan. Kunjungi arsip berita resmi GenBI Maluku untuk publikasi terbaru.',
      robots: 'noindex, follow',
      ogImageAlt: 'Arsip Berita Resmi GenBI Maluku',
      graph: [
        organizationNode,
        websiteNode,
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Berita & Kegiatan', path: '/berita' },
        ]),
      ],
    });
  }

  // 6. GALLERY PAGE (/galeri)
  if (pathname === '/galeri') {
    const title = 'Galeri Dokumentasi Kegiatan — GenBI Maluku';
    const description =
      'Lihat arsip foto dan video dokumentasi edukasi CBP Rupiah, pendampingan UMKM QRIS, konservasi bakau Teluk Ambon, dan kegiatan seni GenBI Maluku.';

    const leadAlbum = gallery[0];
    const galleryImage = leadAlbum
      ? getThemeAbsImage(leadAlbum.visualTheme)
      : getThemeAbsImage('mangrove');

    return makeMeta({
      title,
      description,
      ogImage: galleryImage,
      ogImageAlt:
        leadAlbum?.title ||
        'Galeri dokumentasi foto dan video kegiatan GenBI Maluku',
      graph: [
        organizationNode,
        websiteNode,
        {
          '@type': 'ImageGallery',
          '@id': `${canonicalUrl}#gallery`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
          publisher: { '@id': organizationId },
          associatedMedia: gallery.map((album) => ({
            '@type': 'ImageGallery',
            name: album.title,
            description: album.description,
            datePublished: album.date,
            contentLocation: {
              '@type': 'Place',
              name: album.location,
            },
            creator: {
              '@type': 'Organization',
              name: album.photographer,
            },
          })),
        },
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Galeri', path: '/galeri' },
        ]),
      ],
    });
  }

  // 7. PRIVACY POLICY (/privasi)
  if (pathname === '/privasi') {
    const title = 'Kebijakan Privasi & Data Resmi — GenBI Maluku';
    const description =
      'Pelajari kebijakan privasi, prinsip transparansi data, dan ketentuan publikasi dokumentasi pada situs resmi GenBI Maluku di bawah binaan KPwBI Maluku.';

    return makeMeta({
      title,
      description,
      ogImage: getThemeAbsImage('leadership'),
      ogImageAlt: 'Kebijakan Privasi dan Tata Kelola Informasi Resmi GenBI Maluku',
      graph: [
        organizationNode,
        websiteNode,
        {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
          publisher: { '@id': organizationId },
        },
        buildBreadcrumbList(cleanOrigin, [
          { name: 'Beranda', path: '/' },
          { name: 'Kebijakan Privasi', path: '/privasi' },
        ]),
      ],
    });
  }

  // 8. INTERNAL ADMIN PANEL (/admin)
  if (pathname === '/admin') {
    const title = 'Panel Pengurus CMS Internal — GenBI Maluku';
    const description =
      'Panel manajemen konten (CMS) internal bagi pengurus GenBI Maluku untuk mengelola publikasi berita, program kerja, galeri, dan informasi beasiswa.';

    return makeMeta({
      title,
      description,
      robots: 'noindex, nofollow',
      ogImage: getThemeAbsImage('leadership'),
      ogImageAlt: 'Panel Pengurus CMS GenBI Maluku',
      graph: [
        organizationNode,
        websiteNode,
        {
          '@type': 'WebPage',
          '@id': `${canonicalUrl}#webpage`,
          url: canonicalUrl,
          name: title,
          description,
          inLanguage: 'id-ID',
          isPartOf: { '@id': websiteId },
        },
      ],
    });
  }

  // 9. 404 FALLBACK
  return makeMeta({
    title: 'Halaman Tidak Ditemukan — GenBI Maluku',
    description:
      'Halaman yang Anda tuju tidak ditemukan di situs resmi GenBI Maluku. Kembali ke beranda untuk melihat program kerja, berita, dan informasi beasiswa BI.',
    robots: 'noindex, follow',
    ogImageAlt: 'Website Resmi GenBI Maluku',
    graph: [organizationNode, websiteNode],
  });
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string): void {
  const el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (el) {
    el.remove();
  }
}

function upsertCanonicalLink(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

const JSON_LD_SCRIPT_ID = 'genbi-structured-data';

function upsertJsonLdScript(structuredData: Record<string, unknown>): void {
  let script = document.getElementById(
    JSON_LD_SCRIPT_ID
  ) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(structuredData).replace(/</g, '\\u003c');
}

/**
 * Applies the computed SEO, Open Graph, Twitter Card, canonical URL,
 * and Schema.org JSON-LD metadata directly to document.head.
 */
export function applyPageSeoMetadata(meta: PageSeoMetadata): void {
  if (typeof document === 'undefined' || !document.head) return;

  document.title = meta.title;
  upsertCanonicalLink(meta.canonicalUrl);

  // Standard SEO
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.robots);

  // Open Graph
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:site_name', meta.ogSiteName);
  upsertMetaTag('property', 'og:locale', meta.ogLocale);
  upsertMetaTag('property', 'og:title', meta.ogTitle);
  upsertMetaTag('property', 'og:description', meta.ogDescription);
  upsertMetaTag('property', 'og:url', meta.ogUrl);
  upsertMetaTag('property', 'og:image', meta.ogImage);
  upsertMetaTag('property', 'og:image:alt', meta.ogImageAlt);

  // Article-specific Open Graph tags (only active on /berita/:slug)
  if (meta.article) {
    upsertMetaTag('property', 'article:published_time', meta.article.publishedTime);
    upsertMetaTag('property', 'article:section', meta.article.section);
    upsertMetaTag('property', 'article:author', meta.article.author);
  } else {
    removeMetaTag('property', 'article:published_time');
    removeMetaTag('property', 'article:section');
    removeMetaTag('property', 'article:author');
  }

  // Twitter / X Cards
  upsertMetaTag('name', 'twitter:card', meta.twitterCard);
  upsertMetaTag('name', 'twitter:title', meta.twitterTitle);
  upsertMetaTag('name', 'twitter:description', meta.twitterDescription);
  upsertMetaTag('name', 'twitter:image', meta.twitterImage);
  upsertMetaTag('name', 'twitter:image:alt', meta.twitterImageAlt);

  // Schema.org JSON-LD
  upsertJsonLdScript(meta.structuredData);
}
