import type { Variants } from 'motion/react';

/**
 * Shared motion tokens for ChiaQR.
 * Grounded in critically-damped springs (bounce: 0) and exponential ease-out curves.
 */

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_IN_FAST = [0.4, 0, 1, 1] as const;

export const SPRING_CRISP = {
  type: 'spring' as const,
  duration: 0.32,
  bounce: 0,
};

export const SPRING_SHEET = {
  type: 'spring' as const,
  duration: 0.38,
  bounce: 0,
};

export const SPRING_POP = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 24,
  mass: 0.8,
};

export const DRAWER_VARIANTS: Variants = {
  initial: {
    opacity: 0,
    height: 0,
    overflow: 'hidden',
  },
  animate: {
    opacity: 1,
    height: 'auto',
    transition: {
      height: { duration: 0.28, ease: EASE_OUT_EXPO },
      opacity: { duration: 0.2, delay: 0.04, ease: EASE_OUT_EXPO },
    },
    transitionEnd: {
      overflow: 'visible',
    },
  },
  exit: {
    opacity: 0,
    height: 0,
    overflow: 'hidden',
    transition: {
      height: { duration: 0.22, ease: EASE_IN_FAST },
      opacity: { duration: 0.14, ease: EASE_IN_FAST },
    },
  },
};

export const STAGGER_CONTAINER: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: EASE_OUT_EXPO,
    },
  },
};

export const STEP_SLIDE_VARIANTS: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 22 : -22,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.28,
      ease: EASE_OUT_EXPO,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -18 : 18,
    transition: {
      duration: 0.18,
      ease: EASE_IN_FAST,
    },
  }),
};
