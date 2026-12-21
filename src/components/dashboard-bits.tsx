"use client";

import { motion } from "motion/react";
import { ease } from "./motion";

// Team progress as a ring: the one focal figure on the dashboard.
export function ProgressRing({ value, size = 132 }: { value: number; size?: number }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Team progress ${value}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sunken)" strokeWidth={9} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={9} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.2, ease }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-mono text-3xl font-medium tabular-nums">{value}<span className="text-base text-ink-3">%</span></span>
    </div>
  );
}

export function ActivityBars({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((x) => x.count));
  return (
    <div className="flex h-32 items-end gap-1.5">
      {data.map((x, i) => (
        <div key={x.day} className="flex h-full flex-1 flex-col justify-end" title={`${x.day}: ${x.count}`}>
          <motion.div
            className="origin-bottom rounded-sm bg-accent"
            style={{ height: `${(x.count / max) * 100}%`, minHeight: x.count ? 3 : 1, opacity: x.count ? 1 : 0.2 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
            transition={{ duration: 0.5, delay: 0.2 + i * 0.03, ease }}
          />
        </div>
      ))}
    </div>
  );
}
