import React, { useEffect, useRef } from 'react';

// Vanta.js NET backdrop, lazy-loaded from CDN only when visible and the
// connection/motion settings allow WebGL animation. Any failure (blocked CDN,
// no WebGL, slow network) leaves the solid navy surface underneath untouched.
type VantaWindow = Window & { VANTA?: { NET: (o: Record<string, unknown>) => { destroy: () => void } }; THREE?: unknown };
let vantaPromise: Promise<boolean> | null = null;
function loadVanta(): Promise<boolean> {
  const w = window as VantaWindow;
  if (w.VANTA?.NET) return Promise.resolve(true);
  vantaPromise ??= new Promise<boolean>((resolve) => {
    const load = (src: string) => new Promise<void>((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = () => res(); s.onerror = () => rej(new Error(src));
      document.head.appendChild(s);
    });
    load('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
      .then(() => load('https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.net.min.js'))
      .then(() => resolve(Boolean(w.VANTA?.NET)))
      .catch(() => resolve(false));
  });
  return vantaPromise;
}

export const VantaBackdrop: React.FC<{ className?: string; backgroundAlpha?: number }> = ({
  className = 'pointer-events-none absolute inset-0 -z-10 overflow-hidden',
  backgroundAlpha = 1,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (conn?.saveData || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return;
    let effect: { destroy: () => void } | null = null;
    let cancelled = false;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      const w = window as VantaWindow;
      if (rect.width === 0 || rect.height === 0) { effect?.destroy(); effect = null; return; }
      if (effect || !w.VANTA?.NET) return;
      try {
        effect = w.VANTA.NET({
          el: node, color: 0xd4a017, backgroundColor: 0x1b2a4a, backgroundAlpha,
          points: window.innerWidth < 768 ? 7 : 11, maxDistance: 20, spacing: 16, showDots: true,
          mouseControls: true, touchControls: false, gyroControls: false,
          minHeight: 64, minWidth: 200, scale: 0.75, scaleMobile: 0.75,
        });
      } catch { effect = null; }
    };
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    loadVanta().then((ok) => { if (!cancelled && ok) sync(); });
    return () => { cancelled = true; observer.disconnect(); effect?.destroy(); };
  }, [backgroundAlpha]);
  return <div ref={ref} aria-hidden="true" className={className} />;
};
