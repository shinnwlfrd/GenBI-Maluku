import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getPageTransitionPreset } from '../utils/cmsLogic';

interface PageTransitionShellProps {
  routeKey: string;
  onExitComplete?: () => void;
  children: React.ReactNode;
}

/**
 * Orchestrates smooth fade-in + subtle upward glide transitions across all routes
 * using Framer Motion's AnimatePresence (mode="wait").
 *
 * - Keeps initial first-paint instantaneous (initial={false}) for zero-latency content availability.
 * - Executes onExitComplete cleanly at the invisible midpoint between outgoing exit and incoming enter.
 * - Respects prefers-reduced-motion via useReducedMotion().
 */
export const PageTransitionShell: React.FC<PageTransitionShellProps> = ({
  routeKey,
  onExitComplete,
  children,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const preset = getPageTransitionPreset(prefersReducedMotion);

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={onExitComplete}
    >
      <motion.div
        key={routeKey}
        data-route-transition={routeKey}
        initial={preset.initial}
        animate={preset.animate}
        exit={preset.exit}
        className={routeKey === '/admin' ? 'w-full' : 'w-full will-change-[opacity,transform]'}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
