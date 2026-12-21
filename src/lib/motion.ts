// Shared motion presets. Use only these so the whole app moves the same way.
export const duration = { fast: 0.12, base: 0.2, slow: 0.32, page: 0.4 } as const;
export const ease = [0.22, 1, 0.36, 1] as const;
export const spring = { type: "spring", stiffness: 500, damping: 40 } as const;
export const softSpring = { type: "spring", stiffness: 300, damping: 30 } as const;

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: duration.slow, ease },
} as const;

export const stagger = (i: number, step = 0.04) => ({ duration: duration.slow, delay: i * step, ease });
