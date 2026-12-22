"use client";

import { animate, AnimatePresence, MotionConfig, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { ease, swap } from "@/lib/motion";

export { ease };

// Respects the OS "reduce motion" setting for every animation below.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function Reveal({ children, delay = 0, y = 16, className }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => `${Math.round(n)}${suffix}`);
  useEffect(() => {
    if (inView) animate(v, to, { duration: 1.2, ease });
  }, [inView, to, v]);
  return (
    <>
      <motion.span ref={ref} aria-hidden>{text}</motion.span>
      <span className="sr-only">{to}{suffix}</span>
    </>
  );
}

// Crossfade whatever is inside when `id` changes (icon or label), with slight blur.
export function Swap({ id, children, className }: { id: string | number; children: React.ReactNode; className?: string }) {
  return (
    <span className={`relative inline-grid place-items-center ${className ?? ""}`}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={id} className="inline-flex items-center gap-1.5" {...swap}>{children}</motion.span>
      </AnimatePresence>
    </span>
  );
}
