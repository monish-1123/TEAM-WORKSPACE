"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { setStar } from "@/app/(app)/starred/actions";

export function StarButton({ kind, id, starred }: { kind: "task" | "page"; id: string; starred: boolean }) {
  const [on, setOn] = useState(starred);
  const [pending, start] = useTransition();
  const toggle = () => {
    setOn(!on);
    start(async () => { const r = await setStar(kind, id, !on).catch(() => ({ ok: false as const, error: "Couldn't save. Check your connection." })); if (!r.ok) { setOn(on); toast.error(r.error); } });
  };
  return (
    <button type="button" aria-pressed={on} aria-label={on ? "Remove star" : "Add star"} disabled={pending} onClick={toggle}
      className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-[transform,background-color] duration-[var(--dur-press)] hover:bg-accent active:scale-90">
      <Star key={String(on)} className={`size-5 transition-[fill,color] duration-[var(--dur-press)] ${on ? "star-pop fill-gold text-gold" : ""}`} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
