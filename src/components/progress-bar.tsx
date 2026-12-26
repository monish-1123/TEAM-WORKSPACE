"use client";

import { motion } from "motion/react";
import { ease } from "@/lib/motion";
import { barColor } from "@/lib/progress";

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** `parts` splits the bar into one piece per person, so you see who is done and not only the average. */
export function ProgressBar({ value, parts = [] }: { value: number; parts?: { name: string; progress: number }[] }) {
  const pieces = parts.length > 1 ? parts : [{ name: "", progress: value }];
  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-1" role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-valuetext={parts.length > 1 ? `${value}%. ${parts.map((p) => `${p.name} ${p.progress}%`).join(", ")}` : undefined}>
        {pieces.map((p, i) => (
          <span key={i} title={p.name ? `${p.name}: ${p.progress}%` : undefined} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-track">
            <motion.span className={`block h-full w-full origin-left rounded-full ${barColor(p.progress)}`} initial={{ scaleX: 0 }} animate={{ scaleX: clamp(p.progress) / 100 }} transition={{ duration: 0.4, ease }} />
          </span>
        ))}
      </div>
      <span className="w-9 text-right font-mono text-xs tabular-nums text-muted-foreground">{value}%</span>
    </div>
  );
}
