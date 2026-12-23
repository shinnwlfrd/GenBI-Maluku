import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CategoryBadge, MemberOfficer, PartnerItem, VisualTheme } from '../types';
import {
  DEFAULT_BLUR_DATA_URL,
  getExplicitOfficerImageUrl,
  getPartnerLogoUrl,
  getThemeBlurDataUrl,
  getThemeImageUrl,
} from '../utils/mediaRegistry';
import {
  LAZY_IMAGE_ROOT_MARGIN,
  getLazyImageObserverOptions,
  shouldEagerLoadImage,
} from '../utils/cmsLogic';
import { ArrowUp, ChevronRight, X } from 'lucide-react';

// ============================================================================
// 1. APP LINK COMPONENT (URL Routing with History API per P1-1)
// ============================================================================
export const AppLink: React.FC<{
  to: string;
  onNavigate: (path: string) => void;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
  ariaCurrent?: 'page' | undefined;
}> = ({ to, onNavigate, className = '', children, ariaLabel, ariaCurrent }) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey
    ) {
      return;
    }
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <a
      href={to}
      onClick={handleClick}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
      className={className}
    >
      {children}
    </a>
  );
};

// ============================================================================
// 2. BUTTON PRIMITIVE (P1-3)
// ============================================================================
type ButtonVariant = 'primary' | 'outline' | 'accent' | 'ghost' | 'link';

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-navy-900 text-white hover:bg-navy-800 px-5 py-2.5 min-h-11 rounded-lg shadow-2xs',
  outline:
    'border-2 border-navy-900 text-navy-900 hover:bg-navy-900/5 px-5 py-2.5 min-h-11 rounded-lg',
  accent:
    'bg-brand-700 text-white hover:bg-brand-800 px-5 py-2.5 min-h-11 rounded-lg shadow-2xs',
  ghost:
    'bg-surface text-ink hover:bg-line px-4 py-2 min-h-11 rounded-lg',
  link:
    'text-teal-700 hover-link-underline px-1 py-1',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
  }
> = ({ variant = 'primary', className = '', children, type = 'button', ...props }) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 text-sm font-semibold hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50 ${buttonVariants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// ============================================================================
// 3. CARD PRIMITIVE (P1-3)
// ============================================================================
export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'article' | 'section';
}> = ({ children, className = '', as: Component = 'div' }) => {
  return (
    <Component
      className={`rounded-xl bg-white border border-line transition-[border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {children}
    </Component>
  );
};

// ============================================================================
// 4. SECTION HEADER PRIMITIVE (P1-3)
// ============================================================================
export const SectionHeader: React.FC<{
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
  align?: 'left' | 'center';
}> = ({ eyebrow, title, action, align = 'left' }) => {
  if (align === 'center') {
    return (
      <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-8 sm:mb-9 md:mb-10 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          {eyebrow}
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
          {title}
        </h2>
        {action && <div className="pt-2">{action}</div>}
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
      <div className="space-y-1.5 max-w-2xl">
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          {eyebrow}
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-ink">{title}</h2>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

// ============================================================================
// 4b. PAGE TITLE BLOCK (redesign v2: one shared hero title pattern for every
// public page so eyebrow, heading scale, and description stay consistent)
// ============================================================================
export const PageTitleBlock: React.FC<{
  eyebrow: string;
  title: string;
  description?: string;
}> = ({ eyebrow, title, description }) => (
  <div className="max-w-2xl">
    <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
      {eyebrow}
    </div>
    <h1 className="mt-2 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.12] tracking-tight text-ink text-balance">
      {title}
    </h1>
    {description && (
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
        {description}
      </p>
    )}
  </div>
);

export const FADE_IN_UP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const FadeInUp: React.FC<{
  children: React.ReactNode;
  className?: string;
  animateOnMount?: boolean;
  delay?: number;
  yOffset?: number;
  viewportMargin?: string;
  ariaLabelledBy?: string;
}> = ({
  children,
  className = '',
  animateOnMount = false,
  delay = 0,
  yOffset,
  viewportMargin = '0px 0px -48px 0px',
  ariaLabelledBy,
}) => {
  const initialY = yOffset ?? (animateOnMount ? 20 : 28);
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      aria-labelledby={ariaLabelledBy}
      initial={reduceMotion ? false : { opacity: 0, y: initialY }}
      {...(animateOnMount
        ? {
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0.48, delay, ease: FADE_IN_UP_EASE },
          }
        : {
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 'some', margin: viewportMargin },
            transition: { duration: 0.52, delay, ease: FADE_IN_UP_EASE },
          })}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export type SectionDesignVariant = 'paper' | 'surface' | 'navy' | 'brand';

const sectionBandBackgrounds: Record<SectionDesignVariant, string> = {
  paper: 'bg-paper',
  surface: 'bg-surface',
  navy: 'bg-navy-900 text-white',
  brand: 'bg-brand-700 text-white',
};

export const SectionBand: React.FC<{
  variant: SectionDesignVariant;
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
  innerClassName?: string;
  animateOnMount?: boolean;
  children: React.ReactNode;
}> = ({
  variant,
  id,
  ariaLabel,
  ariaLabelledBy,
  className = 'py-10 sm:py-12 md:py-14 lg:py-16',
  innerClassName = '',
  animateOnMount = false,
  children,
}) => {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`${sectionBandBackgrounds[variant]} ${className}`}
    >
      {animateOnMount ? (
        <div className={`max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 ${innerClassName}`}>
          {children}
        </div>
      ) : (
        <FadeInUp
          className={`max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-8 ${innerClassName}`}
        >
          {children}
        </FadeInUp>
      )}
    </section>
  );
};

// ============================================================================
// 5. STAT CARD PRIMITIVE (P1-3 & P3 Uniform single-line source)
// ============================================================================
export const StatCard: React.FC<{
  value: string;
  label: string;
  period: string;
  source: string;
}> = ({ value, label, period, source }) => {
  return (
    <div className="p-5 rounded-xl bg-white border border-line flex flex-col justify-between h-full">
      <div>
        <div className="text-2xl sm:text-3xl font-bold text-brand-700 tracking-tight tabular-nums">
          {value}
        </div>
        <div className="text-sm font-semibold text-ink mt-1">{label}</div>
      </div>
      <div className="mt-4 pt-3 border-t border-line text-xs text-ink-muted space-y-0.5">
        <div className="font-semibold text-ink truncate">{period}</div>
        <div className="truncate" title={source}>
          Sumber: {source}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. FIELD PRIMITIVE (P1-3 & P0-2 No 'Email (contoh error)' leak)
// ============================================================================
export const Field: React.FC<{
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ id, label, error, hint, children }) => {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

// ============================================================================
// 7. BADGE KATEGORI (WCAG AA Contrast >= 4.5:1 per P2-2)
// ============================================================================
export const BadgeKategori: React.FC<{ category: CategoryBadge | string }> = ({
  category,
}) => {
  const styles: Record<string, string> = {
    Pendidikan: 'bg-teal-100 text-teal-700', // #0040A0 on #E3EBFA -> 5.50:1
    Kewirausahaan: 'bg-gold-100 text-gold-800', // #8F6806 on #FDF4DC -> 4.92:1
    'Kreativitas dan Seni': 'bg-brand-100 text-brand-700',
    Kominfo: 'bg-navy-100 text-navy-900',
    'Lingkungan Hidup': 'bg-success-100 text-success',
    Sosial: 'bg-navy-100 text-navy-900',
    Pengumuman: 'bg-brand-100 text-brand-700',
    Kebanksentralan: 'bg-surface text-ink',
  };

  const cls = styles[category] || 'bg-surface text-ink';

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-tight whitespace-nowrap shrink-0 ${cls}`}
    >
      {category}
    </span>
  );
};

// ============================================================================
// 8. BREADCRUMB (With Real Anchor Links per P1-1)
// ============================================================================
export const Breadcrumb: React.FC<{
  items: { label: string; to?: string }[];
  onNavigate: (path: string) => void;
}> = ({ items, onNavigate }) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
        <li>
          <AppLink
            to="/"
            onNavigate={onNavigate}
            className="hover:text-brand-700 transition-colors font-medium"
          >
            Beranda
          </AppLink>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={idx} className="flex items-center gap-1.5">
              <ChevronRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              {isLast || !item.to ? (
                <span className="font-semibold text-ink" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <AppLink
                  to={item.to}
                  onNavigate={onNavigate}
                  className="hover:text-brand-700 transition-colors"
                >
                  {item.label}
                </AppLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

// ============================================================================
// 9. LAZY IMAGE WITH INTERSECTION OBSERVER (200px PRELOAD) & BLUR-UP PLACEHOLDER
// ============================================================================
export const LazyImage: React.FC<{
  src: string;
  alt: string;
  blurDataUrl?: string;
  className?: string;
  containerClassName?: string;
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'auto' | 'sync';
  rootMargin?: string;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  imgDataZoomed?: boolean;
  onError?: () => void;
}> = ({
  src,
  alt,
  blurDataUrl = DEFAULT_BLUR_DATA_URL,
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
  loading = 'lazy',
  decoding = 'async',
  rootMargin = LAZY_IMAGE_ROOT_MARGIN,
  referrerPolicy = 'no-referrer',
  imgDataZoomed,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const supportsObserver = typeof IntersectionObserver !== 'undefined';

  const [shouldLoad, setShouldLoad] = useState<boolean>(() =>
    shouldEagerLoadImage(loading, supportsObserver)
  );
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const eager = shouldEagerLoadImage(loading, typeof IntersectionObserver !== 'undefined');
    setShouldLoad(eager);
    setIsLoaded(false);
  }, [src, loading]);

  useEffect(() => {
    if (shouldLoad || !src) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const target = containerRef.current;
    if (!target) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      const intersected = entries.some(
        (entry) => entry.isIntersecting || entry.intersectionRatio > 0
      );
      if (intersected) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, getLazyImageObserverOptions(rootMargin));

    observer.observe(target);
    return () => observer.disconnect();
  }, [shouldLoad, src, rootMargin]);

  useEffect(() => {
    if (!shouldLoad) return;
    const imgNode = imgRef.current;
    if (imgNode && imgNode.complete && imgNode.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [shouldLoad, src]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-surface ${containerClassName}`}
      data-placeholder="blur-up"
      data-lazy-state={shouldLoad ? (isLoaded ? 'loaded' : 'loading') : 'idle'}
      data-loaded={isLoaded ? 'true' : 'false'}
    >
      {/* Low-resolution blur-up LQIP layer visible while awaiting viewport/image load */}
      <img
        src={blurDataUrl}
        alt=""
        aria-hidden="true"
        decoding="sync"
        data-blur-placeholder="true"
        className={`pointer-events-none absolute inset-0 w-full h-full object-cover blur-xl scale-110 transition-opacity duration-500 ease-out ${
          isLoaded ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {/* Warm editorial shimmer highlight over blur-up backdrop while loading */}
      <div
        aria-hidden="true"
        className={`image-placeholder-shimmer pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out ${
          isLoaded ? 'opacity-0' : 'opacity-45'
        }`}
      />
      <img
        ref={imgRef}
        src={shouldLoad ? src : undefined}
        alt={alt}
        loading={loading}
        fetchPriority={loading === 'eager' ? 'high' : undefined}
        decoding={decoding}
        referrerPolicy={referrerPolicy}
        data-zoomed={
          imgDataZoomed === undefined
            ? undefined
            : imgDataZoomed
              ? 'true'
              : 'false'
        }
        onLoad={() => {
          if (shouldLoad) {
            setIsLoaded(true);
          }
        }}
        onError={() => {
          if (shouldLoad) {
            setIsLoaded(true);
            onError?.();
          }
        }}
        className={`${className} relative z-1 transition-[opacity,transform,filter] duration-500 ease-out will-change-[opacity,transform,filter] ${
          isLoaded
            ? 'opacity-100 blur-0'
            : 'opacity-0 blur-md scale-[1.04]'
        }`}
      />
    </div>
  );
};

export const ThematicVisualCard: React.FC<{
  theme: VisualTheme;
  imageUrl?: string;
  alt?: string;
  caption?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}> = ({ theme, imageUrl, alt, caption, className = 'h-48', loading = 'lazy' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedSrc = getThemeImageUrl(theme, imageUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  const renderFallbackArt = () => {
    switch (theme) {
      case 'coastal':
        return (
          <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
            <rect width="600" height="360" fill="#01378F" />
            <circle cx="460" cy="95" r="46" fill="#D4A017" fillOpacity="0.25" />
            <path d="M0 235 Q160 185 330 225 T600 205 L600 360 L0 360 Z" fill="#0040A0" fillOpacity="0.7" />
            <path d="M135 235 L255 160 L375 235 Z" fill="#C00000" />
            <path d="M0 280 Q190 255 370 280 T600 270 L600 360 L0 360 Z" fill="#13203B" />
          </svg>
        );
      case 'qris':
        return (
          <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
            <rect width="600" height="360" fill="#C00000" />
            <circle cx="150" cy="170" r="95" fill="#9E0000" />
            <rect x="350" y="65" width="160" height="210" rx="16" fill="#FAF8F5" fillOpacity="0.12" stroke="#D4A017" strokeWidth="2" />
            <rect x="378" y="95" width="44" height="44" rx="6" stroke="#FAF8F5" strokeWidth="4" fill="none" />
            <rect x="438" y="95" width="44" height="44" rx="6" stroke="#FAF8F5" strokeWidth="4" fill="none" />
            <rect x="378" y="155" width="44" height="44" rx="6" stroke="#FAF8F5" strokeWidth="4" fill="none" />
            <rect x="438" y="155" width="44" height="44" rx="6" fill="#D4A017" />
          </svg>
        );
      case 'mangrove':
        return (
          <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
            <rect width="600" height="360" fill="#0040A0" />
            <circle cx="465" cy="105" r="55" fill="#FAF8F5" fillOpacity="0.16" />
            <path d="M90 265 Q195 180 300 265 T510 245" stroke="#FAF8F5" strokeOpacity="0.4" strokeWidth="5" fill="none" />
            <path d="M0 270 Q200 245 400 270 T600 260 L600 360 L0 360 Z" fill="#01378F" />
          </svg>
        );
      case 'scholarship':
        return (
          <svg viewBox="0 0 600 360" className="w-full h-full object-cover" aria-hidden="true">
            <rect width="600" height="360" fill="#01378F" />
            <polygon points="300,75 435,135 300,195 165,135" fill="#C00000" stroke="#D4A017" strokeWidth="2.5" />
            <path d="M220 165 L220 230 Q300 265 380 230 L380 165" fill="none" stroke="#FAF8F5" strokeWidth="3.5" />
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

  return (
    <figure className="overflow-hidden bg-surface">
      <div className={`relative overflow-hidden bg-surface ${className}`}>
        {!imgFailed && resolvedSrc ? (
          <LazyImage
            src={resolvedSrc}
            blurDataUrl={getThemeBlurDataUrl(theme)}
            alt={alt || caption || 'Dokumentasi kegiatan GenBI Maluku'}
            loading={loading}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          renderFallbackArt()
        )}
      </div>
      {caption && (
        <figcaption className="px-4 py-2.5 bg-surface border-t border-line text-xs text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

// ============================================================================
// 9B. OFFICER PORTRAIT AVATAR WITH INITIALS FALLBACK
// ============================================================================
export const OfficerAvatar: React.FC<{
  member: Pick<MemberOfficer, 'id' | 'name' | 'photoConsent' | 'photoUrl' | 'portraitKey'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ member, size = 'md', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'w-10 h-10 rounded-full text-xs',
    md: 'w-12 h-12 rounded-xl text-sm',
    lg: 'w-16 h-16 rounded-xl text-base',
  };

  const initials = member.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  const src = member.photoConsent ? getExplicitOfficerImageUrl(member) ?? '' : '';

  if (!member.photoConsent || imgFailed || !src) {
    return (
      <div
        aria-hidden="true"
        className={`${sizeClasses[size]} bg-navy-900 text-gold-500 font-bold flex items-center justify-center shrink-0 border border-line ${className}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <LazyImage
      src={src}
      alt={`Foto ${member.name}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      containerClassName={`${sizeClasses[size]} shrink-0 border border-line bg-surface ${className}`}
      className="w-full h-full object-cover object-top"
    />
  );
};

export const OfficerPortraitFrame: React.FC<{
  member?: Pick<MemberOfficer, 'id' | 'name' | 'photoConsent' | 'photoUrl' | 'portraitKey'>;
  roleFallback: string;
}> = ({ member, roleFallback }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = member
    ? member.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join('')
    : roleFallback
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join('');

  const src = member?.photoConsent ? getExplicitOfficerImageUrl(member) ?? '' : '';

  if (!member || !member.photoConsent || imgFailed || !src) {
    return (
      <div
        aria-hidden="true"
        className="aspect-[3/4] w-full bg-navy-900 text-gold-500 flex flex-col items-center justify-center gap-2 border-b border-line"
      >
        <span className="text-2xl font-display font-bold tracking-wide">{initials}</span>
        <span className="text-xs text-white/70 font-medium px-3 text-center">
          {member ? (member.photoConsent ? 'Foto belum tersedia' : 'Foto tidak ditampilkan') : 'Menunggu pembaruan'}
        </span>
      </div>
    );
  }

  return (
    <div className="aspect-[3/4] w-full overflow-hidden bg-surface border-b border-line">
      <div className="w-full h-full hover-media-zoom">
        <LazyImage
          src={src}
          alt={`Foto ${member.name}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          containerClassName="w-full h-full"
          className="w-full h-full object-cover object-top"
        />
      </div>
    </div>
  );
};

export const PartnerLogoTile: React.FC<{
  partner: Pick<PartnerItem, 'name' | 'logoKey' | 'logoUrl'>;
  decorative?: boolean;
}> = ({ partner, decorative = false }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = getPartnerLogoUrl(partner);
  const monogram = partner.logoKey.toUpperCase();

  return (
    <div className="w-32 sm:w-40 h-24 sm:h-28 flex items-center justify-center shrink-0 select-none">
      {imgFailed ? (
        <div
          aria-hidden={decorative || undefined}
          className="w-16 h-16 rounded-full bg-navy-900 text-gold-500 font-display font-bold text-sm tracking-wider flex items-center justify-center"
        >
          {monogram}
        </div>
      ) : (
        <img
          src={src}
          alt={decorative ? '' : partner.name}
          aria-hidden={decorative || undefined}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full w-auto h-full object-contain mix-blend-multiply"
        />
      )}
    </div>
  );
};

// ============================================================================
// 10. ACCESSIBLE NATIVE <dialog> MODAL (P1-4 & PRD 6A.4)
//     Supports Escape key, backdrop click, focus trap, and focus restoration.
// ============================================================================
export const KonfirmasiModal: React.FC<{
  isOpen: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
}> = ({
  isOpen,
  title,
  description,
  onCancel,
  onConfirm,
  confirmLabel = 'Kirim',
  cancelLabel = 'Batal',
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialogNode = dialogRef.current;
    if (!dialogNode) return;

    if (isOpen) {
      if (typeof dialogNode.showModal === 'function' && !dialogNode.open) {
        dialogNode.showModal();
      }
    } else {
      if (typeof dialogNode.close === 'function' && dialogNode.open) {
        dialogNode.close();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onCancel();
        }
      }}
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 m-auto w-full max-w-md rounded-xl p-0 bg-white text-ink shadow-2xl border border-line backdrop:bg-black/60 open:flex open:flex-col"
    >
      <div className="bg-brand-700 px-5 py-3.5 flex items-center justify-between">
        <h3 id={titleId} className="text-base font-bold text-white font-sans">
          {title}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup jendela dialog"
          className="text-white/85 hover:text-white p-1 rounded-md transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6">
        <p className="text-sm text-ink leading-relaxed mb-6">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="accent" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
};

// ============================================================================
// 11. FLOATING BACK-TO-TOP BUTTON (Appears smoothly on downward scroll)
// ============================================================================
export const BackToTopButton: React.FC<{ threshold?: number }> = ({
  threshold = 320,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > threshold);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  const scrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          aria-label="Kembali ke atas halaman"
          title="Kembali ke atas"
          initial={{ opacity: 0, y: 16, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.92 }}
          transition={{ duration: 0.42, ease: FADE_IN_UP_EASE }}
          className="fixed bottom-24 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-brand-700 text-white shadow-lg transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-brand-800 hover:shadow-xl hover:-translate-y-1 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 cursor-pointer sm:h-12 sm:w-12 lg:bottom-8 lg:right-8"
        >
          <ArrowUp className="w-5 h-5" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
