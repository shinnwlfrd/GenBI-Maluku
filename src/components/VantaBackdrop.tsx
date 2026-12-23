import React, { useEffect, useRef } from 'react';

// Vanta.js NET backdrop, lazy-loaded from CDN only when visible and the
// connection/motion settings allow WebGL animation. Any failure (blocked CDN,
// no WebGL, slow network) leaves the solid navy surface underneath untouched.
type VantaWindow = Window & { VANTA?: { NET: (o: Record<string, unknown>) => { destroy: () => void }; WAVES?: (o: Record<string, unknown>) => { destroy: () => void } }; THREE?: unknown };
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
      .then(() => load('https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.waves.min.js').catch(() => undefined))
      .then(() => resolve(Boolean(w.VANTA?.NET || w.VANTA?.WAVES)))
      .catch(() => { vantaPromise = null; resolve(false); });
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
      if (effect || !w.VANTA) return;
      try {
        // Short strips (headers, bottom bar) are only ~64px tall: NET points
        // clump at the initial mouse position into an unreadable blob over the
        // text. WAVES spreads evenly instead; tall surfaces keep NET.
        const short = rect.height < 120;
        effect = short && w.VANTA.WAVES ? w.VANTA.WAVES({
          el: node, color: 0x1e3357, backgroundColor: 0x1b2a4a, backgroundAlpha,
          waveHeight: 8, waveSpeed: 0.7, shininess: 60,
          shoreColor: 0xd4a017, shoreThickness: 1.1, zoom: 0.8,
          mouseControls: false, touchControls: false, gyroControls: false,
          minHeight: 40, minWidth: 200, scale: 1, scaleMobile: 1,
        }) : w.VANTA.NET({
          el: node, color: 0xe3b341, backgroundColor: 0x1b2a4a, backgroundAlpha,
          points: Math.min(16, Math.max(10, Math.round(rect.width / 110))),
          maxDistance: 24, spacing: 15, showDots: true,
          mouseControls: true, touchControls: false, gyroControls: false,
          minHeight: 64, minWidth: 200, scale: 1, scaleMobile: 1,
        });
      } catch { effect = null; }
    };
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    loadVanta().then((ok) => {
      if (!ok || cancelled) return;
      sync();
      window.setTimeout(() => { if (!cancelled && !effect) sync(); }, 900);
    });
    return () => { cancelled = true; observer.disconnect(); effect?.destroy(); };
  }, [backgroundAlpha]);
  return <div ref={ref} aria-hidden="true" className={className} />;
};
