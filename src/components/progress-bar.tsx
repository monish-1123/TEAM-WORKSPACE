"use client";

import { motion } from "motion/react";
import { ease } from "./motion";

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className="h-full rounded-full bg-accent"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease }}
        />
      </div>
      <span className="w-9 text-right font-mono text-xs tabular-nums text-ink-2">{value}%</span>
    </div>
  );
}
