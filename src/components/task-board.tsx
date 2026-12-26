"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { progressFor } from "@/lib/progress";
import { COLUMNS, columnOf } from "@/lib/task-column";
import type { Priority, Status } from "@/lib/types";
import { Avatar } from "./avatar";
import { saveProgress } from "./home/home-tasks";
import { LabelChip } from "./label-chip";
import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";
import type { Face } from "./task-rows";
import { SpaceTag } from "./workspace-icon";

export type BoardTask = {
  id: string; title: string; href: string; priority: Priority; due: string | null; tone: React.ComponentProps<typeof LabelChip>["tone"]; place?: { name: string; color: string };
  mine: { status: Status; progress: number; note: string } | null; // your part, if you are on it
  others: Status[]; faces: Face[];
};

const TINT: Record<Status, string> = { todo: "bg-column-grey", in_progress: "bg-column-blue", blocked: "bg-column-red", done: "bg-column-green" };

/** Tasks in columns. A card is moved by dragging or with its drop-down, and only your own part changes: nobody can finish it for someone else. */
export function TaskBoard({ tasks, me }: { tasks: BoardTask[]; me: string }) {
  const [over, setOver] = useState<Status | null>(null);
  const [, start] = useTransition();
  const [moved, move] = useOptimistic(new Map<string, Status>(), (m, [id, to]: [string, Status]) => new Map(m).set(id, to));
  const statusOf = (t: BoardTask) => moved.get(t.id) ?? t.mine?.status;
  const column = (t: BoardTask) => { const own = statusOf(t); return columnOf(own ? [own, ...t.others] : t.others); };
  const put = (t: BoardTask, to: Status) => {
    if (!t.mine || to === statusOf(t)) return;
    const { note, progress } = t.mine;
    start(async () => {
      move([t.id, to]);
      const r = await saveProgress({ id: t.id, userId: me, note }, to, progressFor(to, progress));
      if (!r.ok) toast.error(r.error);
      else if (columnOf([to, ...t.others]) !== to) toast(`Your part is ${COLUMNS.find(([c]) => c === to)![1].toLowerCase()}. The card moves when the others follow.`);
    });
  };
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {COLUMNS.map(([key, label]) => {
        const cards = tasks.filter((t) => column(t) === key);
        return (
          <section key={key} aria-label={label} onDragOver={(e) => { e.preventDefault(); setOver(key); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={(e) => { e.preventDefault(); setOver(null); const t = tasks.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (t) put(t, key); }}
            className={`min-w-44 flex-1 rounded-lg p-2 transition-colors max-sm:min-w-64 ${over === key ? "bg-selected" : TINT[key]}`}>
            <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-medium"><StatusBadge status={key} /><span className="text-muted-foreground tabular-nums">{cards.length}</span></h2>
            <ul className="min-h-16 space-y-2">
              {cards.map((t) => (
                <li key={t.id} draggable={!!t.mine} onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); e.dataTransfer.effectAllowed = "move"; }}
                  className={`space-y-2 rounded-md border border-border bg-surface p-2.5 text-sm ${t.mine ? "cursor-grab active:cursor-grabbing" : ""}`}>
                  <Link href={t.href} draggable={false} className="block font-medium break-words hover:underline">{t.title}</Link>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <PriorityBadge priority={t.priority} />
                    {t.due && <LabelChip tone={t.tone}>{t.tone === "danger" && "Overdue "}{t.due}</LabelChip>}
                    {t.place && <SpaceTag {...t.place} />}
                    {t.faces.length > 0 && <span className="ml-auto flex -space-x-1.5">{t.faces.slice(0, 4).map((p) => <span key={p.id} className="rounded-full ring-2 ring-surface"><Avatar name={p.name} url={p.url} size={20} /></span>)}</span>}
                  </div>
                  {t.mine && (
                    <label className="flex items-center gap-2 text-xs text-ink-2">{t.others.length ? "My part" : "Move to"}
                      <select value={statusOf(t)} onChange={(e) => put(t, e.target.value as Status)} className="h-7 min-w-0 flex-1 rounded border border-line bg-transparent px-1 text-foreground pointer-coarse:h-10">
                        {COLUMNS.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
                      </select>
                    </label>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
