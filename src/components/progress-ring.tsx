"use client";

import { motion } from "motion/react";
import { ease } from "@/lib/motion";

// Ring colour follows the value: low = warning, mid = primary, complete = success.
export function ProgressRing({ value, size = 132, stroke = 9, label = true }: { value: number; size?: number; stroke?: number; label?: boolean }) {
  const r = (size - stroke - 4) / 2;
  const c = 2 * Math.PI * r;
  const colour = value >= 100 ? "var(--success)" : value < 25 ? "var(--warning)" : "var(--primary)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Progress ${value}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1, ease }}
        />
      </svg>
      {label && (
        <span className="absolute inset-0 grid place-items-center font-mono font-medium tabular-nums" style={{ fontSize: size * 0.24 }}>
          {value}<span className="text-subtle-foreground" style={{ fontSize: size * 0.12 }}>%</span>
        </span>
      )}
    </div>
  );
}
