"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { Flag, Play } from "lucide-react";
import { toast } from "sonner";
import { CheckMark } from "@/components/check-mark";
import { LabelChip } from "@/components/label-chip";
import { btnPrimary } from "@/components/ui";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { updateProgress } from "@/app/(app)/w/[slug]/tasks/actions";
import { dueTone } from "@/lib/dates";
import { bounce, duration, ease, softSpring } from "@/lib/motion";
import type { Priority, Status } from "@/lib/types";

export type HomeTask = {
  id: string; userId: string; title: string; slug: string; workspace: string; icon: string; color: string; space: string | null;
  priority: Priority; status: Status; progress: number; note: string;
  due: string; urgent: boolean; // label and whether to draw it in the urgent colour
  date: string | null; days: number | null; // when it is due, and how many days until then; below 0 is overdue
};

export function saveProgress(t: Pick<HomeTask, "id" | "userId" | "note">, status: Status, progress: number) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ task_id: t.id, user_id: t.userId, status, progress: String(progress), note: t.note })) form.set(k, v);
  // a dropped connection rejects the action; report it instead of crashing the page
  return updateProgress(null, form).catch(() => ({ ok: false as const, error: "Couldn't save. Check your connection." }));
}

export const Place = ({ t }: { t: HomeTask }) => (
  <p className="truncate text-sm text-muted-foreground">{t.workspace}{t.space && <> <span aria-hidden className="px-1">›</span> {t.space}</>}</p>
);

const OPEN = 96; // px the swipe action reveals
const coarse = { sub: (cb: () => void) => { const m = matchMedia("(pointer: coarse)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); }, get: () => matchMedia("(pointer: coarse)").matches };

function Row({ t, start: canStart, onTick }: { t: HomeTask; start: boolean; onTick: (id: string, on: boolean) => void }) {
  const touch = useSyncExternalStore(coarse.sub, coarse.get, () => false);
  const x = useMotionValue(0);
  const actionOpacity = useTransform(x, [0, -24], [0, 1]);
  const [ticked, setTicked] = useState(false);
  const [pending, start] = useTransition();
  const tick = () => {
    setTicked(true);
    onTick(t.id, true);
    animate(x, 0, { duration: duration.menu, ease });
    start(async () => { const r = await saveProgress(t, "done", 100); if (!r.ok) { setTicked(false); onTick(t.id, false); toast.error(r.error); } });
  };
  return (
    <li className="relative overflow-hidden border-t border-border">
      {/* swipe left (touch only) to reveal "Done"; dragging past the edge stretches with resistance */}
      {touch && !ticked && (
        <motion.button type="button" aria-hidden tabIndex={-1} onClick={tick} style={{ opacity: actionOpacity, width: OPEN }}
          className="absolute inset-y-0 right-0 flex items-center justify-center gap-1.5 bg-success text-sm font-medium text-background">
          <CheckMark className="size-4" />Done
        </motion.button>
      )}
      <motion.div className="flex items-center gap-3 bg-transparent px-2 py-2" style={{ x }}
        drag={touch && !ticked ? "x" : false} dragDirectionLock dragConstraints={{ left: -OPEN, right: 0 }} dragElastic={{ left: 0.3, right: 0.1 }} dragMomentum={false}
        onDragEnd={(_, i) => animate(x, i.offset.x < -OPEN / 2 ? -OPEN : 0, { ...softSpring })}>
      <button type="button" role="checkbox" aria-checked={ticked} aria-label={`Mark "${t.title}" done`} disabled={pending || ticked} onClick={tick}
        className={`relative grid size-4 shrink-0 place-items-center rounded-sm border after:absolute after:-inset-3 after:content-['']  ${ticked ? "check-pop border-primary bg-primary text-primary-foreground" : "border-border-strong hover:border-primary"}`}>
        {ticked && <CheckMark />}
      </button>
      <WorkspaceIcon name={t.workspace} icon={t.icon} color={t.color} size={24} className="max-sm:hidden" />
      <div className="min-w-0 flex-1">
        <Link href={`/w/${t.slug}/tasks/${t.id}`} className={`block font-medium hover:underline sm:truncate ${ticked ? "text-muted-foreground line-through" : ""}`}>{t.title}</Link>
        <Place t={t} />
      </div>
      <span className="shrink-0 text-sm text-muted-foreground">{t.days === null && !t.urgent ? t.due : <LabelChip tone={t.days === null ? "danger" : dueTone(t.days)}>{t.due}</LabelChip>}</span>
      <Flag role="img" aria-label={`${t.priority} priority`} strokeWidth={1.5}
        className={`size-4 shrink-0 ${t.priority === "urgent" ? "fill-urgent text-urgent" : t.priority === "high" ? "fill-gold-text text-gold-text" : t.priority === "medium" ? "text-info" : "text-muted-foreground"}`} />
      {canStart && !ticked && <StartButton t={t} />}
      </motion.div>
    </li>
  );
}

/** `limit` shows only the first ones of the chosen workspace; `start` gives the first one a Start button. */
export function TaskList({ tasks, limit, start = false }: { tasks: HomeTask[]; limit?: number; start?: boolean }) {
  const [tab, setTab] = useState("");
  const places = new Map(tasks.map((t) => [t.slug, t.workspace])); // by slug: two workspaces may share a name
  const [dir, setDir] = useState(1); // slide the list the way the tab moved
  const pick = (n: string) => { const all = ["", ...places.keys()]; setDir(Math.sign(all.indexOf(n) - all.indexOf(tab)) || 1); setTab(n); };
  const shown = tasks.filter((t) => !tab || t.slug === tab).slice(0, limit);
  const [ticked, setTicked] = useState<string[]>([]);
  const onTick = (id: string, on: boolean) => setTicked((l) => (on ? [...l, id] : l.filter((x) => x !== id)));
  // a ticked task leaves the list after the refresh; forget it, so it cannot stand in for one that is still open
  const here = ticked.filter((id) => tasks.some((t) => t.id === id));
  if (here.length !== ticked.length) setTicked(here);
  const today = tasks.filter((t) => t.days !== null && t.days <= 0);
  const allDone = today.length > 0 && today.every((t) => here.includes(t.id));
  return (
    <>
      {places.size > 1 && <div className="flex gap-6 overflow-x-auto" role="tablist" aria-label="Filter by workspace">
        {["", ...places.keys()].map((n) => (
          <button key={n} type="button" role="tab" aria-selected={tab === n} onClick={() => pick(n)}
            className={`relative shrink-0 px-2 pb-2.5 text-sm transition-colors duration-[var(--dur-press)] pointer-coarse:py-3 ${tab === n ? "font-medium" : "text-muted-foreground hover:text-foreground"}`}>
            {places.get(n) ?? "All"} ({n ? tasks.filter((t) => t.slug === n).length : tasks.length})
            {tab === n && <motion.span layoutId="home-tab" transition={softSpring} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />}
          </button>
        ))}
      </div>}
      <ul className="slide-in stagger" style={{ "--from": `${dir * 16}px` } as React.CSSProperties} key={tab}>{shown.map((t, i) => <Row key={t.id} t={t} start={start && i === 0} onTick={onTick} />)}</ul>
      {allDone && <AllDone />}
    </>
  );
}

// Peak-end: a small, quiet finish when the last task of the day is ticked.
function AllDone() {
  return (
    <motion.div role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: duration.panel, ease }}
      className="mt-3 flex items-center gap-3 rounded-md border border-border p-3">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-success text-background">
        <motion.span className="absolute inset-0 rounded-full border-2 border-success" initial={{ scale: 1, opacity: 0.6 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.9, ease }} />
        <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={bounce}><CheckMark className="size-5" /></motion.span>
      </span>
      <div><p className="font-medium">All done for today</p><p className="text-sm text-muted-foreground">Nice work. Everything on today&apos;s list is ticked.</p></div>
    </motion.div>
  );
}

export function StartButton({ t }: { t: HomeTask }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const cls = `${btnPrimary} disabled:opacity-60`;
  if (t.status !== "todo") return <Link href={`/w/${t.slug}/tasks/${t.id}`} className={cls}><Play className="size-3.5 fill-current" aria-hidden />Continue</Link>;
  return (
    <button type="button" className={cls} disabled={pending} onClick={() => start(async () => { const r = await saveProgress(t, "in_progress", t.progress); if (r.ok) router.push(`/w/${t.slug}/tasks/${t.id}`); else toast.error(r.error); })}>
      <Play className="size-3.5 fill-current" aria-hidden />Start
    </button>
  );
}
