"use client";

import { motion } from "motion/react";
import { ease } from "@/lib/motion";

export function ProgressBar({ value }: { value: number }) {
  const colour = value >= 100 ? "bg-success" : "bg-primary";
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <motion.div className={`h-full w-full origin-left rounded-full ${colour}`} initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(100, Math.max(0, value)) / 100 }} transition={{ duration: 0.4, ease }} />
      </div>
      <span className="w-9 text-right font-mono text-xs tabular-nums text-muted-foreground">{value}%</span>
    </div>
  );
}
