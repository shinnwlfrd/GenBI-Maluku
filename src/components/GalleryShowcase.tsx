import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Play,
  X,
  ZoomIn,
  ZoomOut,
  Images,
  Download,
} from 'lucide-react';
import { GalleryAlbum, GalleryItem, VisualTheme } from '../types';
import { getExplicitOfficerImageUrl, getThemeBlurDataUrl, getThemeImageUrl } from '../utils/mediaRegistry';
import {
  formatIndonesianDate,
  GalleryBentoLayout,
  getGalleryBentoLayout,
} from '../utils/cmsLogic';
import { LazyImage } from './DesignSystemUI';

function galleryItemSource(item: GalleryItem | undefined, theme: VisualTheme): string {
  if (!item?.archivedMember) return getThemeImageUrl(theme, item?.imageUrl);
  if (!item.archivedMember.photoConsent) return '';
  return getExplicitOfficerImageUrl({ photoUrl: item.imageUrl, portraitKey: item.archivedMember.portraitKey }) ?? '';
}

const ArchivePlaceholder: React.FC<{ name: string }> = ({ name }) => (
  <div className="flex h-full min-h-16 w-full items-center justify-center bg-navy-900 text-white" aria-label={`Foto ${name} tidak ditampilkan`}>
    <span className="text-2xl font-bold">{name.split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</span>
  </div>
);

const GalleryFallbackArt: React.FC<{ theme: VisualTheme }> = ({ theme }) => {
  switch (theme) {
    case 'coastal':
      return (
        <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="600" height="360" fill="#01378F" />
          <circle cx="460" cy="95" r="46" fill="#D4A017" fillOpacity="0.25" />
          <path d="M0 235 Q160 185 330 225 T600 205 L600 360 L0 360 Z" fill="#0040A0" fillOpacity="0.7" />
          <path d="M135 235 L255 160 L375 235 Z" fill="#C00000" />
        </svg>
      );
    case 'qris':
      return (
        <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="600" height="360" fill="#C00000" />
          <circle cx="150" cy="170" r="95" fill="#9E0000" />
          <rect x="350" y="65" width="160" height="210" rx="16" fill="#FAF8F5" fillOpacity="0.12" stroke="#D4A017" strokeWidth="2" />
        </svg>
      );
    case 'mangrove':
      return (
        <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="600" height="360" fill="#0040A0" />
          <circle cx="465" cy="105" r="55" fill="#FAF8F5" fillOpacity="0.16" />
          <path d="M0 270 Q200 245 400 270 T600 260 L600 360 L0 360 Z" fill="#01378F" />
        </svg>
      );
    case 'cultural':
      return (
        <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="600" height="360" fill="#9E0000" />
          <circle cx="300" cy="180" r="95" stroke="#D4A017" strokeWidth="3" fill="none" strokeOpacity="0.65" />
          <circle cx="300" cy="180" r="52" fill="#D4A017" fillOpacity="0.25" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="600" height="360" fill="#01378F" />
          <circle cx="300" cy="175" r="82" stroke="#D4A017" strokeWidth="2.5" fill="none" />
          <circle cx="300" cy="175" r="44" fill="#C00000" />
        </svg>
      );
  }
};

const GalleryAlbumTile: React.FC<{
  album: GalleryAlbum;
  layout: GalleryBentoLayout;
  onSelect: (album: GalleryAlbum) => void;
  className?: string;
}> = ({ album, layout, onSelect, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const firstItem = album.items[0];
  const resolvedSrc = galleryItemSource(firstItem, album.visualTheme);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  const photoCount = album.items.filter((i) => i.mediaType === 'Photo').length;
  const videoCount = album.items.filter((i) => i.mediaType === 'Video').length;
  const countLabel = [
    photoCount > 0 ? `${photoCount} Foto` : '',
    videoCount > 0 ? `${videoCount} Video` : '',
  ].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      onClick={() => onSelect(album)}
      aria-label={`Buka album kegiatan: ${album.title} (${album.items.length} item)`}
      className={`group relative block w-full text-left overflow-hidden rounded-2xl bg-navy-900 ring-1 ring-black/10 shadow-xs hover:-translate-y-0.5 hover:shadow-xl hover:ring-brand-700/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 focus-visible:ring-offset-paper transition-[box-shadow,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
        layout.isFeatured ? 'min-h-[300px] sm:min-h-[260px]' : 'min-h-[240px] sm:min-h-0'
      } ${layout.spanClasses} ${className}`}
    >
      <div className="gallery-zoom-media absolute inset-0 w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] group-focus-visible:scale-[1.035] will-change-transform">
        {!imgFailed && resolvedSrc ? (
          <LazyImage
            src={resolvedSrc}
            blurDataUrl={getThemeBlurDataUrl(album.visualTheme)}
            alt={album.title}
            loading="lazy"
            decoding="async"
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : firstItem?.archivedMember ? <ArchivePlaceholder name={firstItem.title} /> : (
          <GalleryFallbackArt theme={album.visualTheme} />
        )}
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/32 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-black/15 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" />

      {/* Top badges */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-white/95 drop-shadow-xs">
          <span className="text-gold-100 font-semibold">{album.category}</span>
          <span aria-hidden="true" className="text-white/55">·</span>
          <span>{formatIndonesianDate(album.date)}</span>
        </div>

        <span
          aria-hidden="true"
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-xs border border-white/25 text-white text-xs font-semibold transition-[background-color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-brand-700 group-hover:border-brand-700"
        >
          <Images className="w-3.5 h-3.5" />
          <span>{countLabel || `${album.items.length} Item`}</span>
        </span>
      </div>

      {/* Bottom title & location */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 lg:p-6 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
        <h2
          className={`font-display font-bold text-white leading-snug line-clamp-2 ${
            layout.isFeatured
              ? 'text-lg sm:text-xl lg:text-2xl max-w-xl'
              : 'text-base sm:text-lg'
          }`}
        >
          {album.title}
        </h2>

        {layout.isFeatured && (
          <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed line-clamp-2 max-w-xl hidden sm:block">
            {album.description}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/80">
          <span>{album.location}</span>
          <span aria-hidden="true" className="text-white/45">·</span>
          <span>{album.photographer}</span>
        </div>
      </div>
    </button>
  );
};

export const GalleryAlbumGrid: React.FC<{
  albums: GalleryAlbum[];
  onSelectAlbum: (album: GalleryAlbum) => void;
  compact?: boolean;
  onResetFilters?: () => void;
}> = ({ albums, onSelectAlbum, compact = false, onResetFilters }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Galeri beranda di mobile: satu baris yang bergeser otomatis; berhenti
  // saat disentuh/difokuskan dan menghormati reduced motion.
  useEffect(() => {
    if (!compact) return;
    const el = scrollRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let paused = false;
    const pause = () => { paused = true; };
    const resume = () => { paused = false; };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', resume);
    const id = window.setInterval(() => {
      if (paused || document.hidden || window.innerWidth >= 640) return;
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
  }, [compact]);

  if (albums.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white px-6 py-12 text-center space-y-3">
        <p className="font-display text-lg font-bold text-ink">
          Belum ada album kegiatan pada kombinasi filter ini
        </p>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          Pilih kategori atau jenis media lain untuk melihat arsip dokumentasi kegiatan GenBI Maluku.
        </p>
        {onResetFilters && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Tampilkan Semua Album
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      tabIndex={compact ? 0 : undefined}
      aria-label={compact ? 'Galeri kegiatan pilihan, geser untuk menelusuri' : undefined}
      className={`transition-[gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        compact
          ? 'flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 sm:snap-none sm:overflow-visible sm:pb-0 sm:auto-rows-[230px] md:grid-cols-12 md:auto-rows-[235px] lg:grid-cols-12 lg:auto-rows-[210px]'
          : 'grid grid-flow-dense grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 sm:auto-rows-[250px] md:grid-cols-12 md:gap-6 md:auto-rows-[245px] lg:grid-cols-12 lg:auto-rows-[225px] xl:auto-rows-[245px]'
      }`}
    >
      {albums.map((album, index) => (
        <GalleryAlbumTile
          key={album.id}
          album={album}
          layout={getGalleryBentoLayout(index, albums.length)}
          onSelect={onSelectAlbum}
          className={compact ? 'min-w-[78%] shrink-0 snap-start sm:min-w-0' : ''}
        />
      ))}
    </div>
  );
};

export const GalleryAlbumLightbox: React.FC<{
  albums: GalleryAlbum[];
  activeAlbumId: string | null;
  onSelectAlbumId: (id: string | null) => void;
  onViewAllGallery?: () => void;
}> = ({ albums, activeAlbumId, onSelectAlbumId, onViewAllGallery }) => {
  const [activeItemIdx, setActiveItemIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const activeAlbum = albums.find((a) => a.id === activeAlbumId) || null;
  const activeItem = activeAlbum && activeAlbum.items[activeItemIdx] ? activeAlbum.items[activeItemIdx] : null;

  useEffect(() => {
    setActiveItemIdx(0);
    setImgFailed(false);
    setIsZoomed(false);
  }, [activeAlbumId]);

  useEffect(() => {
    if (!activeAlbum) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [Boolean(activeAlbum)]);

  useEffect(() => {
    if (!activeAlbum || !activeItem) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSelectAlbumId(null);
      } else if (event.key === 'ArrowRight' && activeAlbum.items.length > 1) {
        setActiveItemIdx((prev) => (prev + 1) % activeAlbum.items.length);
      } else if (event.key === 'ArrowLeft' && activeAlbum.items.length > 1) {
        setActiveItemIdx((prev) => (prev - 1 + activeAlbum.items.length) % activeAlbum.items.length);
      } else if (event.key === '+' || event.key === '=') {
        setIsZoomed(true);
      } else if (event.key === '-') {
        setIsZoomed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeAlbum, activeItem, activeItemIdx, onSelectAlbumId]);

  if (!activeAlbum || !activeItem) return null;

  const resolvedSrc = galleryItemSource(activeItem, activeItem.visualTheme);
  const hasMultipleItems = activeAlbum.items.length > 1;

  const goPrevItem = () => {
    setActiveItemIdx((prev) => (prev - 1 + activeAlbum.items.length) % activeAlbum.items.length);
  };

  const goNextItem = () => {
    setActiveItemIdx((prev) => (prev + 1) % activeAlbum.items.length);
  };

  return (
    <div
      className="lightbox-overlay-enter fixed inset-0 z-50 h-dvh w-screen flex flex-col bg-[#07090E]/95 backdrop-blur-md text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-album-title"
      data-testid="gallery-lightbox"
    >
      {/* 1. Header */}
      <header className="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3.5 border-b border-white/10 bg-black/40">
        <div className="min-w-0 flex items-center gap-x-2.5 text-xs sm:text-sm text-white/80">
          <span className="font-semibold text-gold-500 whitespace-nowrap">
            {activeAlbum.category}
          </span>
          <span aria-hidden="true" className="text-white/35">·</span>
          <span className="truncate text-white/90 font-medium">
            {activeAlbum.title}
          </span>
          {hasMultipleItems && (
            <>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                Foto {activeItemIdx + 1} / {activeAlbum.items.length}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {resolvedSrc && <a
            href={resolvedSrc}
            download={`genbi-maluku-${activeAlbum.id}-${activeItem.id}.jpg`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Unduh foto resolusi penuh"
            className="h-10 px-3 rounded-lg bg-white/10 hover:bg-gold-500 hover:text-ink border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover-btn-glide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline whitespace-nowrap">Unduh</span>
          </a>}

          <button
            type="button"
            disabled={!resolvedSrc}
            onClick={() => setIsZoomed((prev) => !prev)}
            aria-pressed={isZoomed}
            aria-label={isZoomed ? 'Kembalikan ukuran foto' : 'Perbesar detail foto'}
            className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/25 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover-btn-glide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            {isZoomed ? (
              <>
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline whitespace-nowrap">Reset Zoom</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline whitespace-nowrap">Perbesar Detail</span>
              </>
            )}
          </button>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => onSelectAlbumId(null)}
            aria-label="Tutup Lightbox"
            className="w-10 h-10 rounded-lg bg-white/10 hover:bg-brand-700 border border-white/15 text-white flex items-center justify-center hover-btn-glide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 2. Media Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-3 sm:px-14 md:px-18 lg:px-24 py-3 sm:py-5 overflow-hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) onSelectAlbumId(null);
        }}
      >
        <div
          key={activeItem.id}
          className={`lightbox-overlay-enter relative max-w-full max-h-full flex items-center justify-center overflow-hidden rounded-xl ring-1 ring-white/15 shadow-2xl bg-black/50 ${
            isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
          onClick={() => setIsZoomed((prev) => !prev)}
        >
          {!imgFailed && resolvedSrc ? (
            <LazyImage
              src={resolvedSrc}
              blurDataUrl={getThemeBlurDataUrl(activeItem.visualTheme)}
              alt={activeItem.title}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              imgDataZoomed={isZoomed}
              onError={() => setImgFailed(true)}
              containerClassName="relative flex items-center justify-center bg-black/50"
              className={`block max-w-[92vw] sm:max-w-[84vw] md:max-w-[80vw] max-h-[54dvh] sm:max-h-[62dvh] md:max-h-[64dvh] w-auto h-auto object-contain transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[transform,scale] ${
                isZoomed ? 'scale-[1.55]' : 'scale-100'
              }`}
            />
          ) : (
            <div className="w-[min(86vw,780px)] aspect-video">
               {activeItem.archivedMember ? <ArchivePlaceholder name={activeItem.title} /> : <GalleryFallbackArt theme={activeItem.visualTheme} />}
            </div>
          )}

          {activeItem.mediaType === 'Video' && !isZoomed && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15"
            >
              <span className="w-16 h-16 rounded-full bg-gold-500 text-ink flex items-center justify-center shadow-xl ring-4 ring-white/25">
                <Play className="w-7 h-7 fill-current ml-1" />
              </span>
            </div>
          )}
        </div>

        {/* Item Navigation Controls within Album */}
        {hasMultipleItems && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrevItem();
              }}
              aria-label="Foto sebelumnya dalam album"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-brand-700 text-white border border-white/20 backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNextItem();
              }}
              aria-label="Foto berikutnya dalam album"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-brand-700 text-white border border-white/20 backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* 3. Footer Details & Filmstrip */}
      <footer className="shrink-0 border-t border-white/10 bg-black/65 px-4 sm:px-8 py-3.5 sm:py-4">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="space-y-1 min-w-0">
              <h3
                id="lightbox-album-title"
                className="text-base sm:text-xl font-display font-bold text-white leading-snug"
              >
                {activeItem.title}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed line-clamp-2">
                {activeItem.caption}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/65 pt-0.5">
                <span>{activeAlbum.location}</span>
                <span aria-hidden="true">·</span>
                <span>{formatIndonesianDate(activeAlbum.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{activeItem.durationOrResolution}</span>
                <span aria-hidden="true">·</span>
                <span>Fotografer: {activeAlbum.photographer}</span>
              </div>
            </div>

            {onViewAllGallery && (
              <button
                type="button"
                onClick={() => {
                  onSelectAlbumId(null);
                  onViewAllGallery();
                }}
                className="self-start text-xs font-semibold text-gold-500 hover:underline whitespace-nowrap shrink-0 cursor-pointer pt-0.5"
              >
                Buka Semua Album →
              </button>
            )}
          </div>

          {/* Filmstrip of items in this album */}
          {hasMultipleItems && (
            <div
              className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-0.5 pt-1"
              role="tablist"
              aria-label="Pilih foto dalam album"
            >
              {activeAlbum.items.map((thumbItem, idx) => {
                const isSelected = idx === activeItemIdx;
                const thumbSrc = galleryItemSource(thumbItem, thumbItem.visualTheme);
                return (
                  <button
                    key={thumbItem.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Tampilkan foto ${idx + 1}: ${thumbItem.title}`}
                    onClick={() => setActiveItemIdx(idx)}
                    className={`relative shrink-0 w-14 h-10 sm:w-16 sm:h-11 rounded-lg overflow-hidden transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
                      isSelected
                        ? 'ring-2 ring-gold-500 opacity-100'
                        : 'opacity-45 hover:opacity-90 hover:scale-[1.03] ring-1 ring-white/15'
                    }`}
                  >
                    {thumbSrc ? <LazyImage
                      src={thumbSrc}
                      blurDataUrl={getThemeBlurDataUrl(thumbItem.visualTheme)}
                      alt=""
                      loading="lazy"
                      rootMargin="200px 200px"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      containerClassName="w-full h-full"
                      className="w-full h-full object-cover"
                    /> : <ArchivePlaceholder name={thumbItem.title} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
};
