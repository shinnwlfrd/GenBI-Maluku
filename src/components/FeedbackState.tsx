import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw } from 'lucide-react';
import { Button, SectionBand } from './DesignSystemUI';

export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <Loader2 aria-hidden="true" className={`animate-spin motion-reduce:animate-none ${className}`} />
);

// Skeleton bars shown when loading outlasts a short grace period (slow networks):
// they reserve the panel shape instead of leaving a blank branded loader.
export const PanelSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div aria-hidden="true" className={`w-full max-w-sm space-y-3 ${className}`}>
    <div className="h-4 w-2/3 rounded bg-white/25 animate-pulse motion-reduce:animate-none" />
    <div className="h-4 w-full rounded bg-white/20 animate-pulse motion-reduce:animate-none" />
    <div className="h-4 w-5/6 rounded bg-white/20 animate-pulse motion-reduce:animate-none" />
    <div className="h-24 w-full rounded-xl bg-white/15 animate-pulse motion-reduce:animate-none" />
  </div>
);

type StatusTone = 'success' | 'error' | 'info' | 'loading';

const statusSurfaces: Record<StatusTone, string> = {
  success: 'border-success/25 bg-success-100',
  error: 'border-danger/25 bg-danger-100',
  info: 'border-line bg-surface',
  loading: 'border-line bg-white',
};

const statusText: Record<StatusTone, string> = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-ink',
  loading: 'text-ink',
};

const statusIcons: Record<Exclude<StatusTone, 'loading'>, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const APPEAR_MS = 200;
const EXPAND_MS = 500;
const HOLD_MS = 1500;
const CLOSE_MS = 500;
const VISIBLE_MS = APPEAR_MS + EXPAND_MS + HOLD_MS;

function getToastRoot(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const existing = document.getElementById('genbi-toast-root');
  if (existing) return existing;
  const root = document.createElement('div');
  root.id = 'genbi-toast-root';
  root.className = 'pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-50 flex flex-col items-center gap-2 px-4';
  document.body.appendChild(root);
  return root;
}

export const StatusNotice: React.FC<{
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
  persistent?: boolean;
}> = ({ tone, children, className = '', persistent = false }) => {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const textKey = typeof children === 'string' || typeof children === 'number' ? String(children) : '';
  const autoDismiss = !persistent && tone !== 'loading';
  const Icon = tone === 'loading' ? null : statusIcons[tone];

  useEffect(() => { setRoot(getToastRoot()); }, []);

  useEffect(() => {
    setOpen(true);
  }, [textKey, tone]);

  useEffect(() => {
    if (!autoDismiss) return;
    const timer = window.setTimeout(() => setOpen(false), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [autoDismiss, textKey, tone]);

  if (!root) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key={`${tone}-${textKey}`}
          role={tone === 'error' ? 'alert' : 'status'}
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion
            ? { opacity: 0, transition: { duration: 0.01 } }
            : { opacity: 0, transition: { delay: 0.3, duration: 0.2 } }}
          transition={{ duration: reduceMotion ? 0.01 : APPEAR_MS / 1000, ease: 'easeOut' }}
          className={`pointer-events-auto w-fit max-w-[min(26rem,calc(100vw-2rem))] ${className}`}
        >
          <motion.div
              className={`relative overflow-hidden rounded-xl border shadow-lg ${statusSurfaces[tone]}`}
              initial={reduceMotion ? false : { clipPath: 'inset(0 calc(100% - 2.75rem) 0 0 round 0.75rem)' }}
              animate={{ clipPath: 'inset(0 0 0 0 round 0.75rem)' }}
              exit={reduceMotion ? undefined : {
                clipPath: 'inset(0 calc(100% - 2.75rem) 0 0 round 0.75rem)',
                transition: { duration: CLOSE_MS / 1000, ease: [0.4, 0, 1, 1] },
              }}
              transition={{
                delay: reduceMotion ? 0 : APPEAR_MS / 1000,
                duration: reduceMotion ? 0.01 : EXPAND_MS / 1000,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
            <div className="relative flex items-start gap-2.5 px-3.5 py-3 text-sm font-medium">
              <motion.span
                aria-hidden="true"
                className={`mt-0.5 flex shrink-0 ${statusText[tone]}`}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: reduceMotion ? 0 : 0.05, duration: reduceMotion ? 0.01 : 0.15, ease: 'easeOut' }}
              >
                {Icon ? <Icon className="h-4 w-4" aria-hidden={true} /> : <Spinner className="h-4 w-4" />}
              </motion.span>
              <motion.span
                className={`min-w-0 ${statusText[tone]}`}
                initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: reduceMotion ? 0 : (APPEAR_MS + 120) / 1000,
                  duration: reduceMotion ? 0.01 : (EXPAND_MS - 120) / 1000,
                  ease: 'easeOut',
                }}
              >
                {children}
              </motion.span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    root
  );
};

export const ErrorPage: React.FC<{
  code?: string;
  eyebrow?: string;
  title: string;
  description: React.ReactNode;
  onHome: () => void;
  homeLabel?: string;
  onRetry?: () => void;
  secondary?: { label: string; onClick: () => void };
}> = ({
  code,
  eyebrow = 'Terjadi kesalahan',
  title,
  description,
  onHome,
  homeLabel = 'Kembali ke Beranda',
  onRetry,
  secondary,
}) => {
  const reduceMotion = useReducedMotion();

  return (
    <SectionBand
      variant="paper"
      animateOnMount
      className="py-14 sm:py-16 md:py-20 pb-24"
      innerClassName="max-w-3xl text-center space-y-6"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="relative mx-auto inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border-2 border-brand-700/30"
          animate={reduceMotion ? undefined : { scale: [1, 1.16], opacity: [0.65, 0] }}
          transition={{ duration: 2.2, repeat: 1, ease: 'easeOut' }}
        />
        {code ? (
          <span className="font-display text-2xl font-bold tracking-tight">{code}</span>
        ) : (
          <AlertTriangle className="h-9 w-9" aria-hidden="true" />
        )}
      </motion.div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{eyebrow}</p>
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
        <div className="mx-auto max-w-lg text-sm text-ink-muted sm:text-base">{description}</div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {onRetry && (
          <Button onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba Lagi
          </Button>
        )}
        <Button variant={onRetry ? 'outline' : 'primary'} onClick={onHome}>{homeLabel}</Button>
        {secondary && (
          <Button variant="outline" onClick={secondary.onClick}>{secondary.label}</Button>
        )}
      </div>
    </SectionBand>
  );
};
