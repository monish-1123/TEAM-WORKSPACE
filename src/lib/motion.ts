// The one motion file. JS (motion/react) and CSS (--dur-*, --ease-*) read the same numbers.
// Press 100-150ms, menus 150-220ms, panels and pages 250-350ms.
export const duration = { press: 0.12, menu: 0.18, panel: 0.3, page: 0.3 } as const;
export const ease = [0.22, 1, 0.36, 1] as const; // out: things entering
export const easeIn = [0.55, 0, 1, 0.45] as const; // in: things leaving
export const spring = { type: "spring", stiffness: 500, damping: 40 } as const;
export const softSpring = { type: "spring", stiffness: 300, damping: 30 } as const;
export const bounce = { type: "spring", stiffness: 520, damping: 22 } as const; // small overshoot, ~3%

// Icon / label swap: crossfade with a hint of blur and scale. Blur stays <= 2px and brief.
export const swap = {
  initial: { opacity: 0, scale: 0.85, filter: "blur(2px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: duration.press, ease } },
  exit: { opacity: 0, scale: 0.85, filter: "blur(2px)", transition: { duration: duration.press, ease: easeIn } },
} as const;

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: duration.panel, ease },
} as const;

// Lists: only the first 8 rows stagger; the rest appear with the page.
export const STAGGER_MAX = 8;
export const stagger = (i: number, step = 0.04) => ({ duration: duration.panel, delay: Math.min(i, STAGGER_MAX) * step, ease });
