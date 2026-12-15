import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Instagram, Link2, Linkedin, Share2, X } from 'lucide-react';
import { buildArticleShareLinks } from '../utils/cmsLogic';

interface ArticleShareBarProps {
  title: string;
  slug: string;
}

interface ArticleCardShareFooterProps {
  title: string;
  slug: string;
  author: string;
  readMoreAction: React.ReactNode;
}

type ShareFeedback = 'idle' | 'link' | 'instagram';

const WhatsAppIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-4 h-4 shrink-0 fill-current"
    aria-hidden="true"
  >
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 19.05 4.9 9.85 9.85 0 0 0 12.04 2Zm5.78 14.01c-.24.68-1.41 1.31-1.95 1.39-.5.08-1.13.11-1.82-.11-.42-.14-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.14.32-.29.49-.14.17-.31.38-.44.51-.15.14-.3.3-.13.59.17.29.76 1.25 1.63 2.02 1.12 1 2.07 1.31 2.36 1.46.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.56.34.07.12.07.7-.17 1.38Z" />
  </svg>
);

async function copyTextToClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }
    throw new Error('Clipboard API unavailable');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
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

function useArticleShareActions(title: string, slug: string) {
  const [feedback, setFeedback] = useState<ShareFeedback>('idle');
  const timerRef = useRef<number | null>(null);

  const articleUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/berita/${slug}`
      : `/berita/${slug}`;

  const shareLinks = buildArticleShareLinks(title, articleUrl);

  const clearFeedbackTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    setFeedback('idle');
    clearFeedbackTimer();
    return () => clearFeedbackTimer();
  }, [slug]);

  const scheduleReset = () => {
    clearFeedbackTimer();
    timerRef.current = window.setTimeout(() => {
      setFeedback('idle');
      timerRef.current = null;
    }, 3000);
  };

  const handleCopyLink = async () => {
    await copyTextToClipboard(articleUrl);
    setFeedback('link');
    scheduleReset();
  };

  const handleInstagramShare = () => {
    void copyTextToClipboard(`${title}\n${articleUrl}`);
    setFeedback('instagram');
    scheduleReset();
  };

  return {
    shareLinks,
    feedback,
    handleCopyLink,
    handleInstagramShare,
  };
}

interface ShareButtonsRowProps {
  title: string;
  shareLinks: ReturnType<typeof buildArticleShareLinks>;
  feedback: ShareFeedback;
  onCopyLink: () => void;
  onInstagramShare: () => void;
  compactGridOnMobile?: boolean;
}

const ShareButtonsRow: React.FC<ShareButtonsRowProps> = ({
  title,
  shareLinks,
  feedback,
  onCopyLink,
  onInstagramShare,
  compactGridOnMobile = false,
}) => {
  const baseControlClasses =
    'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold border hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700';

  const containerClass = compactGridOnMobile
    ? 'grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2'
    : 'flex flex-wrap items-center gap-2';

  return (
    <div className={containerClass}>
      <button
        type="button"
        onClick={onCopyLink}
        aria-label={`Salin tautan artikel "${title}"`}
        className={`${baseControlClasses} ${
          feedback === 'link'
            ? 'bg-success-100 border-success/40 text-success'
            : 'bg-white border-line text-ink hover:bg-brand-100 hover:border-brand-700/40 hover:text-brand-700'
        }`}
      >
        {feedback === 'link' ? (
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{feedback === 'link' ? 'Tautan Tersalin!' : 'Salin Tautan'}</span>
      </button>

      <a
        href={shareLinks.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Bagikan artikel "${title}" ke WhatsApp`}
        className={`${baseControlClasses} bg-white border-line text-ink hover:bg-success-100 hover:border-success/40 hover:text-success`}
      >
        <WhatsAppIcon />
        <span>WhatsApp</span>
      </a>

      <a
        href={shareLinks.instagram}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onInstagramShare}
        aria-label={`Bagikan artikel "${title}" ke Instagram (salin judul dan tautan)`}
        className={`${baseControlClasses} ${
          feedback === 'instagram'
            ? 'bg-brand-100 border-brand-700/40 text-brand-700'
            : 'bg-white border-line text-ink hover:bg-brand-100 hover:border-brand-700/40 hover:text-brand-700'
        }`}
      >
        <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Instagram</span>
      </a>

      <a
        href={shareLinks.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Bagikan artikel "${title}" ke LinkedIn`}
        className={`${baseControlClasses} bg-white border-line text-ink hover:bg-navy-100 hover:border-navy-900/40 hover:text-navy-900`}
      >
        <Linkedin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>LinkedIn</span>
      </a>
    </div>
  );
};

export const ArticleShareBar: React.FC<ArticleShareBarProps> = ({
  title,
  slug,
}) => {
  const { shareLinks, feedback, handleCopyLink, handleInstagramShare } =
    useArticleShareActions(title, slug);

  const statusMessage =
    feedback === 'link'
      ? 'Tautan artikel berhasil disalin ke papan klip.'
      : feedback === 'instagram'
      ? 'Judul & tautan disalin ke papan klip, siap ditempel di Instagram.'
      : '';

  return (
    <div
      className="space-y-2"
      aria-label="Bagikan artikel ke media sosial"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted whitespace-nowrap shrink-0">
          <Share2 className="w-3.5 h-3.5 text-brand-700" aria-hidden="true" />
          Bagikan:
        </span>

        <ShareButtonsRow
          title={title}
          shareLinks={shareLinks}
          feedback={feedback}
          onCopyLink={handleCopyLink}
          onInstagramShare={handleInstagramShare}
        />
      </div>

      {statusMessage && (
        <p role="status" aria-live="polite" className="text-xs font-medium text-teal-700">
          {statusMessage}
        </p>
      )}
    </div>
  );
};

export const ArticleCardShareFooter: React.FC<ArticleCardShareFooterProps> = ({
  title,
  slug,
  author,
  readMoreAction,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const { shareLinks, feedback, handleCopyLink, handleInstagramShare } =
    useArticleShareActions(title, slug);

  useEffect(() => {
    setIsOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const statusMessage =
    feedback === 'link'
      ? 'Tautan artikel disalin ke papan klip.'
      : feedback === 'instagram'
      ? 'Judul & tautan disalin, siap ditempel di Instagram.'
      : '';

  return (
    <div className="border-t border-line bg-paper">
      <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-ink-muted">Oleh {author}</span>

        <div className="flex items-center gap-3 ml-auto">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-label={`Bagikan artikel "${title}"`}
            className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${
              isOpen
                ? 'bg-brand-100 border-brand-700/40 text-brand-700'
                : 'bg-white border-line text-ink hover:bg-surface hover:border-brand-700/40 hover:text-brand-700'
            }`}
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Bagikan</span>
          </button>

          {readMoreAction}
        </div>
      </div>

      {isOpen && (
        <div
          id={panelId}
          aria-label={`Opsi bagikan untuk artikel ${title}`}
          className="px-6 py-3.5 bg-surface border-t border-line space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Bagikan ke Platform atau Salin Tautan
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup menu bagikan"
              className="w-7 h-7 rounded-md text-ink-muted hover:text-ink hover:bg-white border border-transparent hover:border-line transition-[color,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <ShareButtonsRow
            title={title}
            shareLinks={shareLinks}
            feedback={feedback}
            onCopyLink={handleCopyLink}
            onInstagramShare={handleInstagramShare}
            compactGridOnMobile
          />

          <p
            role="status"
            aria-live="polite"
            className={`text-xs font-medium min-h-[1rem] ${
              statusMessage ? 'text-teal-700' : 'text-ink-muted'
            }`}
          >
            {statusMessage ||
              'Pilih salin tautan atau bagikan langsung ke WhatsApp, Instagram, dan LinkedIn.'}
          </p>
        </div>
      )}
    </div>
  );
};
