"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Check, X } from "lucide-react";

export type Step = { label: string; href: string; done: boolean };

export function GettingStarted({ slug, steps }: { slug: string; steps: Step[] }) {
  const key = `tw-start-${slug}`;
  const hidden = useSyncExternalStore(
    (cb) => { window.addEventListener("storage", cb); return () => window.removeEventListener("storage", cb); },
    () => localStorage.getItem(key) === "1",
    () => true,
  );
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Getting started <span className="ml-1 font-mono text-xs text-muted-foreground">{done}/{steps.length}</span></h2>
        <button aria-label="Dismiss" onClick={() => { localStorage.setItem(key, "1"); window.dispatchEvent(new Event("storage")); }} className="rounded p-1 text-muted-foreground hover:bg-accent"><X className="size-4" aria-hidden /></button>
      </div>
      <ul className="mt-3 space-y-1">
        {steps.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent">
              <span className={`grid size-4.5 place-items-center rounded-full border ${s.done ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{s.done && <Check className="size-3" aria-hidden />}</span>
              <span className={s.done ? "text-muted-foreground line-through" : ""}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
