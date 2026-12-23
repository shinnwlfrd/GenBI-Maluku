import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { OrganizationUnit, SocialChannel } from '../types';
import { AppLink, FADE_IN_UP_EASE, FadeInUp } from './DesignSystemUI';
import { VantaBackdrop } from './VantaBackdrop';
import {
  Menu,
  X,
  Instagram,
  Youtube,
  Building2,
  Home,
  Users,
  Briefcase,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryLinks: { path: string; label: string }[] = [
    { path: '/', label: 'Beranda' },
    { path: '/tentang', label: 'Tentang Kami' },
    { path: '/program', label: 'Program Kerja' },
    { path: '/berita', label: 'Berita & Kegiatan' },
    { path: '/galeri', label: 'Galeri' },
  ];

  // Navigasi bawah khusus mobile (pola tersendiri, bukan adaptasi nav desktop).
  const mobileNavItems = [
    { path: '/', label: 'Beranda', Icon: Home },
    { path: '/tentang', label: 'Tentang', Icon: Users },
    { path: '/program', label: 'Program', Icon: Briefcase },
    { path: '/berita', label: 'Berita', Icon: FileText },
    { path: '/galeri', label: 'Galeri', Icon: ImageIcon },
  ];

  const isRouteActive = (linkPath: string) => {
    if (linkPath === '/') return currentPath === '/';
    return currentPath === linkPath || currentPath.startsWith(`${linkPath}/`);
  };

  const handleNav = (path: string) => {
    onNavigate(path);
    setMobileMenuOpen(false);
    if (!path.includes('#')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 isolate z-40 overflow-hidden border-b border-navy-800 bg-navy-900 text-white shadow-2xs">
      <VantaBackdrop />
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 md:gap-8 md:px-8 lg:px-8">
        {/* Zone 1: Consistent Serif Wordmark */}
        <AppLink
          to="/"
          onNavigate={handleNav}
          className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-white font-display whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 rounded-xs"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1">
            <img src="/logo-genbi.webp" alt="" aria-hidden="true" width={40} height={40} className="h-full w-full object-contain" />
          </span>
          <span>GenBI Maluku</span>
        </AppLink>

        {/* Zone 2: 5 Concise Single-Line Desktop Navigation Links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {primaryLinks.map((link) => {
            const active = isRouteActive(link.path);
            return (
              <AppLink
                key={link.path}
                to={link.path}
                onNavigate={handleNav}
                ariaCurrent={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:origin-left after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? 'text-white font-semibold after:bg-white after:scale-x-100'
                    : 'text-white/85 hover:text-white after:bg-white/60 after:scale-x-0 hover:after:scale-x-100'
                }`}
              >
                {link.label}
              </AppLink>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action scrolling directly to #bantuan-pendidikan on Beranda */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <AppLink
            to="/#bantuan-pendidikan"
            onNavigate={handleNav}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-white text-navy-900 hover:bg-navy-100 hover-btn-glide shadow-2xs hover:shadow-sm whitespace-nowrap shrink-0"
          >
            Info Bantuan Pendidikan
          </AppLink>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="hidden items-center">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="p-2 rounded-lg text-white hover:bg-white/10 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Dropdown Drawer with Editorial Motion */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            key="mobile-tablet-drawer"
            aria-label="Navigasi Seluler dan Tablet"
            initial={{ opacity: 0, height: 0 }}
            animate={{
              opacity: 1,
              height: 'auto',
              transition: { duration: 0.28, ease: FADE_IN_UP_EASE },
            }}
            exit={{
              opacity: 0,
              height: 0,
              transition: { duration: 0.2, ease: FADE_IN_UP_EASE },
            }}
            className="lg:hidden overflow-hidden bg-brand-800 border-t border-white/15"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 pt-3 pb-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                {primaryLinks.map((link) => {
                  const active = isRouteActive(link.path);
                  return (
                    <AppLink
                      key={link.path}
                      to={link.path}
                      onNavigate={handleNav}
                      ariaCurrent={active ? 'page' : undefined}
                      className={`flex items-center w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-gold-500 text-ink font-semibold'
                          : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      {link.label}
                    </AppLink>
                  );
                })}
              </div>
              <div className="pt-2.5 border-t border-white/15">
                <AppLink
                  to="/#bantuan-pendidikan"
                  onNavigate={handleNav}
                  className="flex items-center justify-center w-full min-h-[44px] text-center px-3.5 py-2.5 rounded-lg text-sm font-semibold bg-gold-500 text-ink hover:bg-gold-600 transition-colors"
                >
                  Info Bantuan Pendidikan BI
                </AppLink>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Navigasi bawah khusus mobile: target sentuh 56px, label selalu tampil,
          zona bebas jempol, dan aman terhadap area gestur perangkat. */}
      <nav
        aria-label="Navigasi bawah seluler"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-900 text-white lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {mobileNavItems.map(({ path, label, Icon }) => {
            const active = isRouteActive(path);
            return (
              <AppLink
                key={path}
                to={path}
                onNavigate={handleNav}
                ariaCurrent={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-500 ${
                  active
                    ? 'bg-white/10 font-bold text-white shadow-[inset_0_2px_0_0_#D4A017]'
                    : 'text-white/85 active:bg-white/10'
                }`}
              >
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                {label}
              </AppLink>
            );
          })}
        </div>
      </nav>
    </header>
  );
};

const GmailIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-4 h-4 shrink-0 fill-current"
    aria-hidden="true"
  >
    <path d="M21.5 5.75v12.5A1.75 1.75 0 0 1 19.75 20H17.5v-8.85L12 15.25l-5.5-4.1V20H4.25A1.75 1.75 0 0 1 2.5 18.25V5.75A1.75 1.75 0 0 1 5.3 4.35L12 9.4l6.7-5.05a1.75 1.75 0 0 1 2.8 1.4Z" />
  </svg>
);

const SocialPlatformIcon: React.FC<{ platform: SocialChannel['platform'] }> = ({
  platform,
}) => {
  if (platform === 'Gmail') {
    return <GmailIcon />;
  }
  if (platform === 'Instagram') {
    return <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
  return <Youtube className="w-4 h-4 shrink-0" aria-hidden="true" />;
};

async function copyEmailToClipboard(email: string): Promise<void> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(email);
      return;
    }
    throw new Error('Clipboard API unavailable');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = email;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

interface FooterProps {
  orgUnits: OrganizationUnit[];
  onNavigate: (path: string) => void;
  onSelectUnitTab?: (unitId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  orgUnits,
  onNavigate,
  onSelectUnitTab,
}) => {
  const [channelNotice, setChannelNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const komisariatUnits = orgUnits.filter((u) => u.scope === 'komisariat');

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = (message: string) => {
    setChannelNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setChannelNotice(null);
      noticeTimerRef.current = null;
    }, 3200);
  };

  const handleLink = (path: string) => {
    onNavigate(path);
    if (!path.includes('#')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleKomisariatClick = (unitId: string) => {
    onSelectUnitTab?.(unitId);
    onNavigate('/tentang#pengurus-komisariat');
  };

  const handleGmailClick = (unitLabel: string, emailAddress: string) => {
    void copyEmailToClipboard(emailAddress);
    showNotice(`Email ${unitLabel} (${emailAddress}) disalin & membuka mail.`);
  };

  const getShortUnitLabel = (unit: OrganizationUnit): string => {
    if (unit.scope === 'wilayah') return 'GenBI Wilayah';
    if (unit.campus === 'Universitas Pattimura') return 'Unpatti';
    return unit.campus || unit.name;
  };

  const renderSocialIcon = (
    unit: OrganizationUnit,
    ch: OrganizationUnit['socialChannels'][number],
    sizeClass: string
  ) => {
    const unitLabel = getShortUnitLabel(unit);
    const fullUnitLabel =
      unit.scope === 'wilayah' ? 'GenBI Maluku (Wilayah)' : unit.name;
    const key = `${unit.id}-${ch.platform}`;
    if (ch.platform === 'Gmail') {
      return (
        <a
          key={key}
          href={ch.url || `mailto:${ch.handle}`}
          onClick={() => handleGmailClick(unitLabel, ch.handle)}
          aria-label={`Gmail ${fullUnitLabel} (${ch.handle})`}
          title={`Gmail \u00b7 ${ch.handle} (klik untuk salin & kirim)`}
          className={`${sizeClass} rounded-lg text-gold-500 hover:bg-gold-500 hover:text-ink hover-btn-glide flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500`}
        >
          <SocialPlatformIcon platform={ch.platform} />
        </a>
      );
    }
    if (ch.url) {
      return (
        <a
          key={key}
          href={ch.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${ch.platform} ${fullUnitLabel} (${ch.handle})`}
          title={`${ch.platform} \u00b7 ${ch.handle}`}
          className={`${sizeClass} rounded-lg text-white/80 hover:bg-gold-500 hover:text-ink hover-btn-glide flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500`}
        >
          <SocialPlatformIcon platform={ch.platform} />
        </a>
      );
    }
    return (
      <button
        key={key}
        type="button"
        onClick={() =>
          showNotice(`${ch.platform} ${unitLabel}: ${ch.handle.toLowerCase()}.`)
        }
        aria-label={`${ch.platform} ${fullUnitLabel} (${ch.handle})`}
        title={`${ch.platform} \u00b7 ${ch.handle}`}
        className={`${sizeClass} rounded-lg text-white/80 hover:text-gold-500 hover:bg-white/10 hover-btn-glide flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500`}
      >
        <SocialPlatformIcon platform={ch.platform} />
      </button>
    );
  };

  const wilayahUnit = orgUnits.find((u) => u.scope === 'wilayah');

  return (
    <footer
      id="kontak"
      className="bg-navy-900 text-paper scroll-mt-16"
    >
      <FadeInUp
        yOffset={24}
        viewportMargin="0px 0px -24px 0px"
        className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 py-10 md:py-12 lg:py-12 space-y-8"
      >
        {/* 7-COLUMN UNIFIED FOOTER GRID (2 + 1 + 2 + 2) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-8 md:gap-9 lg:gap-6 items-start">
          {/* PETAK 1 & 2 (2/7): Penjelasan GenBI Maluku */}
          <div className="sm:col-span-2 lg:col-span-2 space-y-3">
            <AppLink
              to="/"
              onNavigate={handleLink}
              className="inline-flex items-center gap-3 text-xl font-bold tracking-tight text-white font-display hover:text-gold-500 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
                <img src="/logo-genbi.webp" alt="" aria-hidden="true" width={48} height={48} className="h-full w-full object-contain" />
              </span>
              <span>GenBI Maluku</span>
            </AppLink>
            <p className="text-sm font-medium text-white/85 leading-relaxed">
              Generasi Baru Indonesia · Provinsi Maluku
            </p>
            <p className="text-xs text-white/70 leading-relaxed max-w-sm">
              Komunitas mahasiswa penerima Bantuan Pendidikan Bank Indonesia di wilayah Provinsi Maluku yang berperan sebagai Frontliners, Agent of Changes, dan Future Leaders di bawah binaan KPwBI Provinsi Maluku.
            </p>
          </div>

          {/* PETAK 3 (1/7): Navigasi */}
          <div className="lg:col-span-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold-500 mb-3.5 font-sans">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <AppLink to="/" onNavigate={handleLink} className="inline-block hover:text-gold-500 hover-link-underline whitespace-nowrap">
                  Beranda
                </AppLink>
              </li>
              <li>
                <AppLink to="/tentang" onNavigate={handleLink} className="inline-block hover:text-gold-500 hover-link-underline whitespace-nowrap">
                  Tentang Kami
                </AppLink>
              </li>
              <li>
                <AppLink to="/program" onNavigate={handleLink} className="inline-block hover:text-gold-500 hover-link-underline whitespace-nowrap">
                  Program Kerja
                </AppLink>
              </li>
              <li>
                <AppLink to="/berita" onNavigate={handleLink} className="inline-block hover:text-gold-500 hover-link-underline whitespace-nowrap">
                  Berita & Kegiatan
                </AppLink>
              </li>
              <li>
                <AppLink to="/galeri" onNavigate={handleLink} className="inline-block hover:text-gold-500 hover-link-underline whitespace-nowrap">
                  Galeri
                </AppLink>
              </li>
            </ul>
          </div>

          {/* PETAK 4 (1/7): Komisariat Kampus Mitra — deliberately compact */}
          <div className="lg:col-span-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold-500 mb-2.5 font-sans">
              Komisariat Kampus Mitra
            </h3>
            <ul className="space-y-2">
              {komisariatUnits.map((unit) => (
                <li key={unit.id}>
                  <button
                    type="button"
                    onClick={() => handleKomisariatClick(unit.id)}
                    className="group text-left flex items-start gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 rounded-sm"
                  >
                    <Building2
                      className="w-3.5 h-3.5 text-gold-500 shrink-0 mt-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
                      <span className="block text-xs font-semibold text-white/90 group-hover:text-gold-500 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] leading-snug">
                        {unit.campus || unit.name}
                      </span>
                      <span className="block text-[11px] text-white/55 group-hover:text-white/75 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] leading-snug">
                        {unit.period}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* PETAK 5-7 (3/7): Media Sosial & Email, rightmost footer column
              aligned with the other footer columns. Inside it: row 1 = the 3
              komisariat labels (3 columns), row 2 = their social icons
              (9 columns, 3 per komisariat aligned under its label). The
              Wilayah unit sits in the heading row. */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-3">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gold-500 font-sans text-center">
              Media Sosial & Email
            </h3>
            {wilayahUnit && (
              <div className="space-y-1.5 text-center">
                <span className="block text-xs font-semibold text-white/80">
                  GenBI Maluku
                </span>
                {wilayahUnit.jargon && (
                  <span className="block text-[11px] italic text-gold-500">
                    &ldquo;{wilayahUnit.jargon}&rdquo;
                  </span>
                )}
                <div className="flex items-center justify-center gap-1.5">
                  {wilayahUnit.socialChannels.map((ch) =>
                    renderSocialIcon(wilayahUnit, ch, 'w-11 h-11')
                  )}
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="grid grid-cols-3 gap-3">
              {komisariatUnits.map((unit) => (
                <div key={unit.id} className="min-w-0">
                  <p
                    className="text-sm font-semibold leading-snug text-white/90"
                    title={unit.campus || unit.name}
                  >
                    {getShortUnitLabel(unit)}
                  </p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-9 gap-1.5 mt-2">
              {komisariatUnits.flatMap((unit) =>
                unit.socialChannels.map((ch) => renderSocialIcon(unit, ch, 'w-full h-11'))
              )}
            </div>
          </div>

          {channelNotice && (
            <p
              role="status"
              aria-live="polite"
              className="text-[11px] text-white/70 leading-snug"
            >
              {channelNotice}
            </p>
          )}
          </div>
        </div>

        {/* MINIMAL COPYRIGHT BAR */}
        <div className="pt-6 border-t border-white/12 text-xs text-white/65">
          © GenBI Maluku · KPwBI Provinsi Maluku
        </div>
      </FadeInUp>
    </footer>
  );
};
