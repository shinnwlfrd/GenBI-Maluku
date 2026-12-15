import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmailFormat,
  validateContactInput,
  getPublicPosts,
  isScholarshipOpen,
  canRolePublish,
  canRoleManageDivisions,
  canDeleteMediaItem,
  filterOfficersByUnit,
  filterProgramsByDivision,
  formatIndonesianDate,
  buildArticleShareLinks,
  getGalleryBentoLayout,
  getGalleryCategories,
  filterGalleryAlbums,
  getPageTransitionPreset,
  LAZY_IMAGE_ROOT_MARGIN,
  LAZY_IMAGE_THRESHOLD,
  getLazyImageObserverOptions,
  shouldEagerLoadImage,
  resolveDivisionFeaturedVisual,
  validateNewsletterSubscription,
  filterNewsletterSubscribers,
  sanitizeCsvCell,
  buildNewsletterCsvContent,
  INITIAL_POSTS,
  INITIAL_EVENTS,
  INITIAL_SCHOLARSHIP,
  INITIAL_MEMBERS,
  INITIAL_DIVISIONS,
  INITIAL_PROGRAMS,
  INITIAL_GALLERY_ALBUMS,
  INITIAL_ORG_UNITS,
  INITIAL_PARTNERS,
  INITIAL_NEWSLETTER_SUBSCRIBERS,
} from './cmsLogic';
import { buildPageSeoMetadata } from './seoMetadata';

test('formatIndonesianDate converts YYYY-MM-DD into natural Indonesian date (P2-4)', () => {
  assert.equal(formatIndonesianDate('2026-11-30'), '30 November 2026');
  assert.equal(formatIndonesianDate('2026-10-18'), '18 Oktober 2026');
});

test('INITIAL_DIVISIONS contains the exact 5 canonical divisions from PRD v1.2', () => {
  const names = INITIAL_DIVISIONS.map((d) => d.name);
  assert.deepEqual(names, [
    'Pendidikan',
    'Kewirausahaan',
    'Kreativitas dan Seni',
    'Kominfo',
    'Lingkungan Hidup',
  ]);
});

test('filterOfficersByUnit strictly separates Wilayah and Komisariat officers (PRD v1.2 Section 8.6)', () => {
  const wilayah = filterOfficersByUnit(INITIAL_MEMBERS, 'unit-wilayah');
  assert.ok(wilayah.length > 0);
  assert.equal(
    wilayah.every((m) => m.scope === 'wilayah' && m.unitId === 'unit-wilayah'),
    true,
    'Wilayah tab must only show GenBI Maluku regional officers'
  );

  const uin = filterOfficersByUnit(INITIAL_MEMBERS, 'unit-uin');
  assert.ok(uin.length > 0);
  assert.equal(
    uin.every(
      (m) =>
        m.scope === 'komisariat' &&
        m.campus === 'UIN A. M. Sangadji'
    ),
    true,
    'UIN tab must only show UIN A. M. Sangadji officers'
  );
});

test('filterProgramsByDivision filters programs strictly by the 5 canonical divisions', () => {
  const kominfoProgs = filterProgramsByDivision(INITIAL_PROGRAMS, 'Kominfo');
  assert.ok(kominfoProgs.length > 0);
  assert.equal(
    kominfoProgs.every((p) => p.divisionName === 'Kominfo'),
    true
  );
});

test('getPublicPosts only returns Published articles and hides Drafts', () => {
  const publicPosts = getPublicPosts(INITIAL_POSTS);
  assert.equal(
    publicPosts.every((p) => p.status === 'Published'),
    true,
    'Draft articles must never leak to public view'
  );
});

test('isScholarshipOpen evaluates deadline and editorial status accurately', () => {
  assert.equal(isScholarshipOpen(INITIAL_SCHOLARSHIP, '2026-10-26'), true);
  assert.equal(isScholarshipOpen(INITIAL_SCHOLARSHIP, '2026-12-15'), false);

  const archivedScholarship = { ...INITIAL_SCHOLARSHIP, status: 'Archived' as const };
  assert.equal(isScholarshipOpen(archivedScholarship, '2026-10-26'), false);
});

test('RBAC permissions enforce publish and master division rules', () => {
  assert.equal(canRolePublish('Author'), false);
  assert.equal(canRolePublish('Editor'), true);
  assert.equal(canRoleManageDivisions('Editor'), false);
  assert.equal(canRoleManageDivisions('Super Admin'), true);
});

test('canDeleteMediaItem blocks deletion when media is still linked to an article (PRD 8.6)', () => {
  const linkedMedia = INITIAL_GALLERY_ALBUMS[0];
  const check = canDeleteMediaItem(linkedMedia, INITIAL_POSTS);
  assert.equal(check.allowed, false);

  const unlinkedMedia = INITIAL_GALLERY_ALBUMS[3];
  const check2 = canDeleteMediaItem(unlinkedMedia, INITIAL_POSTS);
  assert.equal(check2.allowed, true);
});

test('validateEmailFormat and validateContactInput validate properly', () => {
  const res1 = validateEmailFormat('format-salah');
  assert.equal(res1.valid, false);

  const good = validateContactInput({
    senderName: 'Maria Latuconsina',
    email: 'maria@unpatti.ac.id',
    subject: 'Pertanyaan Kuota Beasiswa BI',
    message: 'Halo pengurus GenBI Maluku, mohon informasi jadwal sosialisasi di Fakultas Ekonomi.',
  });
  assert.equal(good.valid, true);
});

test('INITIAL_ORG_UNITS provides Gmail, Instagram, and YouTube channels per unit', () => {
  assert.equal(INITIAL_ORG_UNITS.length, 4);
  for (const unit of INITIAL_ORG_UNITS) {
    assert.ok(unit.description.length > 0);
    assert.deepEqual(
      unit.socialChannels.map((c) => c.platform),
      ['Gmail', 'Instagram', 'YouTube']
    );
    const gmail = unit.socialChannels.find((c) => c.platform === 'Gmail');
    assert.ok(gmail?.url?.startsWith('mailto:'));
  }
});

test('INITIAL_MEMBERS includes the 5 core Wilayah roles and 4 core roles for each Komisariat', () => {
  const wilayahRoles = filterOfficersByUnit(INITIAL_MEMBERS, 'unit-wilayah')
    .filter((m) => m.divisionName === 'Pengurus Inti')
    .map((m) => m.role);
  assert.deepEqual(wilayahRoles, [
    'Ketua Umum',
    'Wakil Ketua Umum',
    'Sekretaris Umum',
    'Bendahara Umum',
    'Koordinator Media Wilayah',
  ]);

  for (const unitId of ['unit-unpatti', 'unit-ukim', 'unit-uin']) {
    const komisariatRoles = filterOfficersByUnit(INITIAL_MEMBERS, unitId)
      .filter((m) => m.divisionName === 'Pengurus Inti')
      .map((m) => m.role);
    assert.deepEqual(komisariatRoles, [
      'Koordinator Komisariat',
      'Wakil Koordinator Komisariat',
      'Sekretaris Komisariat',
      'Bendahara Komisariat',
    ]);
  }
});

test('INITIAL_PARTNERS lists the 4 verified core institutional partners with distinct logo keys', () => {
  assert.equal(INITIAL_PARTNERS.length, 4);
  assert.equal(
    INITIAL_PARTNERS.every((p) => p.verifiedPermission),
    true
  );
  assert.deepEqual(
    INITIAL_PARTNERS.map((p) => p.logoKey),
    ['bi', 'unpatti', 'ukim', 'uin']
  );
});

test('buildArticleShareLinks builds properly encoded WhatsApp, Instagram, and LinkedIn share URLs', () => {
  const title = 'GenBI Mengajar: Edukasi CBP Rupiah & QRIS';
  const url = 'https://genbimaluku.or.id/berita/genbi-mengajar-pesisir';
  const links = buildArticleShareLinks(title, url);

  assert.equal(
    links.whatsapp,
    `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`
  );
  assert.equal(links.instagram, 'https://www.instagram.com/');
  assert.equal(
    links.linkedin,
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
  );
});

test('getGalleryBentoLayout produces balanced 12-column responsive bento patterns across counts 1..7', () => {
  // Single item (e.g. Video filter) centers nicely on desktop
  const single = getGalleryBentoLayout(0, 1);
  assert.equal(single.isFeatured, true);
  assert.match(single.spanClasses, /lg:col-span-8/);

  // 3 items (HomePage showcase): 7+5 interlocking cluster
  const three = [0, 1, 2].map((i) => getGalleryBentoLayout(i, 3));
  assert.equal(three[0].isFeatured, true);
  assert.equal(three[1].isFeatured, false);
  assert.equal(three[2].isFeatured, false);
  assert.match(three[0].spanClasses, /lg:col-span-7/);
  assert.match(three[1].spanClasses, /lg:col-span-5/);

  // 5 items (Foto filter): 3-item cluster + balanced 6+6 bottom pair
  const five = [0, 1, 2, 3, 4].map((i) => getGalleryBentoLayout(i, 5));
  assert.match(five[3].spanClasses, /lg:col-span-6/);
  assert.match(five[4].spanClasses, /lg:col-span-6/);

  // 6 items (Semua Media): alternating left-spotlight & right-spotlight clusters
  const six = [0, 1, 2, 3, 4, 5].map((i) => getGalleryBentoLayout(i, 6));
  assert.equal(six[0].isFeatured, true);
  assert.equal(six[4].isFeatured, true);
  assert.match(six[3].spanClasses, /lg:col-span-5/);
  assert.match(six[4].spanClasses, /lg:col-span-7/);
  assert.match(six[5].spanClasses, /lg:col-span-5/);

  // 7 items: trailing single item spans full 12 columns cleanly
  const seventh = getGalleryBentoLayout(6, 7);
  assert.equal(seventh.isFeatured, true);
  assert.match(seventh.spanClasses, /lg:col-span-12/);

  // Tablet md:col-span-* ensures balanced 2-column (6+6) or full-row (12) on md:grid-cols-12
  assert.match(three[0].spanClasses, /md:col-span-12/);
  assert.match(three[1].spanClasses, /md:col-span-6/);
  assert.match(three[2].spanClasses, /md:col-span-6/);
  assert.equal(
    six.every((item) => item.spanClasses.includes('md:col-span-6')),
    true,
    'Even total album counts should pair cleanly 6+6 across 2 columns on tablet'
  );
});

test('getGalleryCategories and filterGalleryAlbums filter albums accurately by category and mediaType', () => {
  const categories = getGalleryCategories(INITIAL_GALLERY_ALBUMS);
  assert.deepEqual(categories, [
    'Semua',
    'Pendidikan',
    'Kewirausahaan',
    'Lingkungan Hidup',
    'Kominfo',
    'Kreativitas dan Seni',
  ]);

  const pendidikanAlbums = filterGalleryAlbums(INITIAL_GALLERY_ALBUMS, {
    category: 'Pendidikan',
  });
  assert.equal(pendidikanAlbums.length, 2);
  assert.equal(
    pendidikanAlbums.every((album) => album.category === 'Pendidikan'),
    true
  );

  const kominfoVideos = filterGalleryAlbums(INITIAL_GALLERY_ALBUMS, {
    category: 'Kominfo',
    mediaType: 'Video',
  });
  assert.equal(kominfoVideos.length, 1);
  assert.equal(kominfoVideos[0].items.some((i) => i.mediaType === 'Video'), true);

  const emptyCombo = filterGalleryAlbums(INITIAL_GALLERY_ALBUMS, {
    category: 'Kewirausahaan',
    mediaType: 'Video',
  });
  assert.equal(emptyCombo.length, 0);
});

test('getPageTransitionPreset provides smooth 0.35s fade-up glide and reduced-motion safe fallback', () => {
  const normal = getPageTransitionPreset(false);
  assert.deepEqual(normal.initial, { opacity: 0, y: 12 });
  assert.equal(normal.animate.opacity, 1);
  assert.equal(normal.animate.y, 0);
  assert.equal(normal.animate.transition.duration, 0.35);
  assert.equal(normal.exit.opacity, 0);
  assert.equal(normal.exit.y, -8);
  assert.equal(normal.exit.transition.duration, 0.18);

  const reduced = getPageTransitionPreset(true);
  assert.equal(reduced.initial.y, 0);
  assert.equal(reduced.animate.y, 0);
  assert.equal(reduced.exit.y, 0);
  assert.equal(reduced.animate.transition.duration <= 0.02, true);
});

test('buildPageSeoMetadata outputs distinct Open Graph, Twitter, and Schema.org JSON-LD for every core page', () => {
  const origin = 'https://genbimaluku.or.id';
  const baseInput = {
    origin,
    posts: INITIAL_POSTS,
    programs: INITIAL_PROGRAMS,
    divisions: INITIAL_DIVISIONS,
    events: INITIAL_EVENTS,
    gallery: INITIAL_GALLERY_ALBUMS,
    orgUnits: INITIAL_ORG_UNITS,
    members: INITIAL_MEMBERS,
    scholarship: INITIAL_SCHOLARSHIP,
    referenceDate: '2026-10-26',
  };

  const getGraphTypes = (sd: Record<string, unknown>): string[] =>
    ((sd['@graph'] as Array<Record<string, unknown>>) || []).map(
      (node) => String(node['@type'])
    );

  // 1. Home page
  const home = buildPageSeoMetadata({ ...baseInput, pathname: '/' });
  assert.equal(home.ogType, 'website');
  assert.equal(home.canonicalUrl, `${origin}/`);
  assert.equal(home.ogUrl, `${origin}/`);
  assert.equal(home.ogSiteName, 'GenBI Maluku');
  assert.equal(home.ogLocale, 'id_ID');
  assert.equal(home.twitterCard, 'summary_large_image');
  assert.ok(home.ogImage.startsWith(`${origin}/`));
  assert.ok(home.description.length >= 120 && home.description.length <= 160);
  const homeTypes = getGraphTypes(home.structuredData);
  assert.ok(homeTypes.includes('Organization'));
  assert.ok(homeTypes.includes('WebSite'));
  assert.ok(homeTypes.includes('FAQPage'));

  // 2. About page
  const about = buildPageSeoMetadata({ ...baseInput, pathname: '/tentang' });
  assert.equal(about.canonicalUrl, `${origin}/tentang`);
  assert.notEqual(about.ogTitle, home.ogTitle);
  const aboutTypes = getGraphTypes(about.structuredData);
  assert.ok(aboutTypes.includes('AboutPage'));
  assert.ok(aboutTypes.includes('BreadcrumbList'));

  // 3. Programs page
  const program = buildPageSeoMetadata({ ...baseInput, pathname: '/program' });
  assert.equal(program.canonicalUrl, `${origin}/program`);
  const programTypes = getGraphTypes(program.structuredData);
  assert.ok(programTypes.includes('CollectionPage'));
  assert.ok(programTypes.includes('BreadcrumbList'));

  // 4. News & Events listing page
  const news = buildPageSeoMetadata({ ...baseInput, pathname: '/berita' });
  assert.equal(news.canonicalUrl, `${origin}/berita`);
  const newsTypes = getGraphTypes(news.structuredData);
  assert.ok(newsTypes.includes('CollectionPage'));
  assert.ok(newsTypes.includes('Event'));

  // 5. Published News Article detail page
  const publishedPost = getPublicPosts(INITIAL_POSTS)[0];
  const article = buildPageSeoMetadata({
    ...baseInput,
    pathname: `/berita/${publishedPost.slug}`,
  });
  assert.equal(article.ogType, 'article');
  assert.equal(article.article?.publishedTime, publishedPost.publishedAt);
  assert.equal(article.article?.section, publishedPost.category);
  assert.equal(article.article?.author, publishedPost.author);
  const articleTypes = getGraphTypes(article.structuredData);
  assert.ok(articleTypes.includes('NewsArticle'));
  assert.ok(articleTypes.includes('BreadcrumbList'));

  // 6. Gallery page
  const galleryMeta = buildPageSeoMetadata({ ...baseInput, pathname: '/galeri' });
  assert.equal(galleryMeta.canonicalUrl, `${origin}/galeri`);
  const galleryTypes = getGraphTypes(galleryMeta.structuredData);
  assert.ok(galleryTypes.includes('ImageGallery'));
  assert.ok(galleryTypes.includes('BreadcrumbList'));

  // 7. Privacy & Admin robots behavior
  const privacy = buildPageSeoMetadata({ ...baseInput, pathname: '/privasi' });
  assert.equal(privacy.robots, 'index, follow');

  const admin = buildPageSeoMetadata({ ...baseInput, pathname: '/admin' });
  assert.equal(admin.robots, 'noindex, nofollow');

  // 8. Draft article slug should not emit NewsArticle or be indexable
  const draftPost = INITIAL_POSTS.find((p) => p.status !== 'Published');
  if (draftPost) {
    const draftMeta = buildPageSeoMetadata({
      ...baseInput,
      pathname: `/berita/${draftPost.slug}`,
    });
    assert.equal(draftMeta.robots, 'noindex, follow');
    assert.equal(draftMeta.ogType, 'website');
    assert.equal(getGraphTypes(draftMeta.structuredData).includes('NewsArticle'), false);
  }
});

test('newsletter subscription validation, filtering, and CSV export helpers enforce integrity and safety', () => {
  // Invalid email format rejected
  const invalid = validateNewsletterSubscription('bukan-email', INITIAL_NEWSLETTER_SUBSCRIBERS);
  assert.equal(invalid.valid, false);

  // Case-insensitive duplicate blocked
  const duplicate = validateNewsletterSubscription(
    '  MARTHA.LATUPUTTY@student.unpatti.ac.id ',
    INITIAL_NEWSLETTER_SUBSCRIBERS
  );
  assert.equal(duplicate.valid, false);
  assert.equal(duplicate.duplicate, true);

  // New valid email normalized
  const valid = validateNewsletterSubscription(
    '  Mahasiswa.Baru@unpatti.ac.id ',
    INITIAL_NEWSLETTER_SUBSCRIBERS
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.normalizedEmail, 'mahasiswa.baru@unpatti.ac.id');

  // Filtering by status & search query
  const verifiedOnly = filterNewsletterSubscribers(INITIAL_NEWSLETTER_SUBSCRIBERS, {
    status: 'Terverifikasi',
  });
  assert.equal(verifiedOnly.length, 2);
  assert.equal(
    verifiedOnly.every((s) => s.status === 'Terverifikasi'),
    true
  );

  const searchResult = filterNewsletterSubscribers(INITIAL_NEWSLETTER_SUBSCRIBERS, {
    searchQuery: 'ukim',
  });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].email, 'claudia.sopaheluwakan@ukim.ac.id');

  // CSV formula neutralization & BOM generation
  assert.equal(sanitizeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  const csv = buildNewsletterCsvContent(verifiedOnly);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /"Email","Status Tinjau","Tanggal Daftar","Sumber Pendaftaran","Catatan"/);
  assert.match(csv, /martha\.latuputty@student\.unpatti\.ac\.id/);
});

test('Intersection Observer lazy image options default to 200px preload margin and safe fallback', () => {
  assert.equal(LAZY_IMAGE_ROOT_MARGIN, '200px 0px');
  assert.equal(LAZY_IMAGE_THRESHOLD, 0.01);

  const defaultOpts = getLazyImageObserverOptions();
  assert.equal(defaultOpts.root, null);
  assert.equal(defaultOpts.rootMargin, '200px 0px');
  assert.equal(defaultOpts.threshold, 0.01);

  const customOpts = getLazyImageObserverOptions('200px 200px');
  assert.equal(customOpts.rootMargin, '200px 200px');

  assert.equal(shouldEagerLoadImage('lazy', true), false);
  assert.equal(shouldEagerLoadImage('eager', true), true);
  assert.equal(shouldEagerLoadImage('lazy', false), true);
});

test('resolveDivisionFeaturedVisual resolves flagship program themes and overrides per division', () => {
  const edu = resolveDivisionFeaturedVisual('Pendidikan', INITIAL_PROGRAMS, INITIAL_POSTS);
  assert.equal(edu.program?.id, 'prog-1');
  assert.equal(edu.imageTheme, 'coastal');

  const ent = resolveDivisionFeaturedVisual('Kewirausahaan', INITIAL_PROGRAMS, INITIAL_POSTS);
  assert.equal(ent.program?.id, 'prog-2');
  assert.equal(ent.imageTheme, 'qris');

  const art = resolveDivisionFeaturedVisual(
    'Kreativitas dan Seni',
    INITIAL_PROGRAMS,
    INITIAL_POSTS
  );
  assert.equal(art.program?.id, 'prog-3');
  assert.equal(art.imageTheme, 'cultural');

  const com = resolveDivisionFeaturedVisual('Kominfo', INITIAL_PROGRAMS, INITIAL_POSTS);
  assert.equal(com.program?.id, 'prog-4');
  assert.equal(com.imageTheme, 'leadership');

  const env = resolveDivisionFeaturedVisual('Lingkungan Hidup', INITIAL_PROGRAMS, INITIAL_POSTS);
  assert.equal(env.program?.id, 'prog-5');
  assert.equal(env.imageTheme, 'mangrove');

  // Verify custom imageUrl override takes precedence on flagship program
  const overridden = resolveDivisionFeaturedVisual(
    'Kominfo',
    INITIAL_PROGRAMS.map((p) =>
      p.id === 'prog-4' ? { ...p, imageUrl: 'https://example.com/custom-kominfo.jpg' } : p
    ),
    INITIAL_POSTS
  );
  assert.equal(overridden.imageUrl, 'https://example.com/custom-kominfo.jpg');
});
