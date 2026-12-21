"use client";

import { motion } from "motion/react";
import { ease } from "@/lib/motion";

export function ActivityBars({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((x) => x.count));
  return (
    <div className="flex h-32 items-end gap-1.5">
      {data.map((x, i) => (
        <div key={x.day} className="flex h-full flex-1 flex-col justify-end" title={`${x.day}: ${x.count}`}>
          <motion.div
            className="origin-bottom rounded-sm bg-primary"
            style={{ height: `${(x.count / max) * 100}%`, minHeight: x.count ? 3 : 1, opacity: x.count ? 1 : 0.2 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
            transition={{ duration: 0.5, delay: 0.2 + i * 0.03, ease }}
          />
        </div>
      ))}
    </div>
  );
}
