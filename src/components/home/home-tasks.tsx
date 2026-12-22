"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState, useTransition } from "react";
import { BookOpen, FileText, Flag, Play, Users } from "lucide-react";
import { toast } from "sonner";
import { CheckMark } from "@/components/check-mark";
import { updateProgress } from "@/app/(app)/w/[slug]/tasks/actions";
import { softSpring } from "@/lib/motion";
import type { Priority, Status } from "@/lib/types";

export type HomeTask = {
  id: string; userId: string; title: string; slug: string; workspace: string; space: string | null;
  priority: Priority; status: Status; progress: number; note: string;
  due: string; urgent: boolean; // label and whether to draw it in the urgent colour
};

function save(t: HomeTask, status: Status, progress: number) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ task_id: t.id, user_id: t.userId, status, progress: String(progress), note: t.note })) form.set(k, v);
  // a dropped connection rejects the action; report it instead of crashing the page
  return updateProgress(null, form).catch(() => ({ ok: false as const, error: "Couldn't save. Check your connection." }));
}

export const Place = ({ t }: { t: HomeTask }) => (
  <p className="truncate text-sm text-muted-foreground">{t.workspace}{t.space && <> <span aria-hidden className="px-1">›</span> {t.space}</>}</p>
);

function Row({ t }: { t: HomeTask }) {
  const [ticked, setTicked] = useState(false);
  const [pending, start] = useTransition();
  const Icon = /meet|sync|call|team/i.test(t.title) ? Users : t.space ? BookOpen : FileText;
  const tick = () => {
    setTicked(true);
    start(async () => { const r = await save(t, "done", 100); if (!r.ok) { setTicked(false); toast.error(r.error); } });
  };
  return (
    <li className="flex items-center gap-4 border-t border-border py-3.5">
      <button type="button" role="checkbox" aria-checked={ticked} aria-label={`Mark "${t.title}" done`} disabled={pending || ticked} onClick={tick}
        className={`grid size-[22px] shrink-0 place-items-center rounded-sm border ${ticked ? "check-pop border-primary bg-primary text-primary-foreground" : "border-border-strong hover:border-primary"}`}>
        {ticked && <CheckMark />}
      </button>
      <Icon className="size-5 shrink-0 text-muted-foreground max-sm:hidden" strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1">
        <Link href={`/w/${t.slug}/tasks/${t.id}`} className={`block text-base hover:underline sm:truncate ${ticked ? "text-muted-foreground line-through" : ""}`}>{t.title}</Link>
        <Place t={t} />
      </div>
      <span className={`shrink-0 text-sm ${t.urgent ? "text-urgent" : "text-muted-foreground"}`}>{t.due}</span>
      <Flag role="img" aria-label={`${t.priority} priority`} strokeWidth={1.5}
        className={`size-4.5 shrink-0 ${t.priority === "urgent" ? "fill-urgent text-urgent" : t.priority === "high" ? "fill-gold-text text-gold-text" : "text-muted-foreground"}`} />
    </li>
  );
}

export function TaskList({ tasks }: { tasks: HomeTask[] }) {
  const [tab, setTab] = useState("");
  const names = [...new Set(tasks.map((t) => t.workspace))];
  const [dir, setDir] = useState(1); // slide the list the way the tab moved
  const pick = (n: string) => { const all = ["", ...names]; setDir(Math.sign(all.indexOf(n) - all.indexOf(tab)) || 1); setTab(n); };
  const shown = tasks.filter((t) => !tab || t.workspace === tab);
  return (
    <>
      <div className="flex gap-6 overflow-x-auto" role="tablist" aria-label="Filter by workspace">
        {["", ...names].map((n) => (
          <button key={n} type="button" role="tab" aria-selected={tab === n} onClick={() => pick(n)}
            className={`relative shrink-0 px-2 pb-2.5 text-sm transition-colors duration-[var(--dur-press)] pointer-coarse:py-3 ${tab === n ? "font-medium" : "text-muted-foreground hover:text-foreground"}`}>
            {n || "All"} ({n ? tasks.filter((t) => t.workspace === n).length : tasks.length})
            {tab === n && <motion.span layoutId="home-tab" transition={softSpring} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>
      <ul className="slide-in stagger" style={{ "--from": `${dir * 16}px` } as React.CSSProperties} key={tab}>{shown.map((t) => <Row key={t.id} t={t} />)}</ul>
    </>
  );
}

export function StartButton({ t }: { t: HomeTask }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const cls = "inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60";
  if (t.status !== "todo") return <Link href={`/w/${t.slug}/tasks/${t.id}`} className={cls}><Play className="size-3.5 fill-current" aria-hidden />Continue</Link>;
  return (
    <button type="button" className={cls} disabled={pending} onClick={() => start(async () => { const r = await save(t, "in_progress", t.progress); if (r.ok) router.push(`/w/${t.slug}/tasks/${t.id}`); else toast.error(r.error); })}>
      <Play className="size-3.5 fill-current" aria-hidden />Start
    </button>
  );
}
