"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Num } from "./number";

function Spark({ data }: { data: number[] }) {
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * 80},${22 - (v / max) * 20}`).join(" ");
  return <svg width="80" height="24" viewBox="0 0 80 24" aria-hidden className="text-primary"><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

// `good` says whether an increase is good news (open tasks up is neutral; overdue up is bad).
export function StatCard({ label, value, suffix, delta, goodWhenUp = true, spark }: {
  label: string; value: number; suffix?: string; delta?: number; goodWhenUp?: boolean; spark?: number[];
}) {
  const up = (delta ?? 0) > 0;
  const good = delta ? (up ? goodWhenUp : !goodWhenUp) : true;
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="font-mono text-2xl font-medium tabular-nums"><Num id={label} value={value} suffix={suffix} /></p>
        {spark && <Spark data={spark} />}
      </div>
      {delta != null && delta !== 0 && (
        <p className={`mt-2 flex items-center gap-1 text-xs ${good ? "text-success" : "text-danger"}`}>
          {up ? <ArrowUpRight className="size-3" strokeWidth={1.75} aria-hidden /> : <ArrowDownRight className="size-3" strokeWidth={1.75} aria-hidden />}
          <span className="font-mono tabular-nums">{Math.abs(delta)}</span> vs last week
        </p>
      )}
    </div>
  );
}
