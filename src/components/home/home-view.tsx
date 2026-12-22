import Link from "next/link";
import { ArrowRight, FileText, Sun } from "lucide-react";
import { Ornament } from "@/components/marks";
import { Place, StartButton, TaskList, type HomeTask } from "./home-tasks";

export type Week = { done: number; active: number; upcoming: number };

const LINES = [
  "Small, steady progress adds up.", "One thing at a time is still progress.", "Start where you are.",
  "Clear the small things, then the big one.", "A calm plan beats a busy day.", "Finish something before lunch.", "Rest is part of the work.",
];
const QUOTES = [
  "Consistent effort creates extraordinary results.", "Done today is better than perfect someday.", "Attention is the best tool you have.",
  "Good teams make progress visible.", "Begin, and the rest gets easier.", "Less, but finished.", "Steady hands build lasting things.",
];

// Arch and leaf, drawn for this app.
function Arch() {
  const leaf = "M0 0C8-9 22-9 30 0C22 9 8 9 0 0Z";
  return (
    <svg viewBox="0 0 112 210" className="h-52 w-28 shrink-0 max-md:hidden" fill="none" stroke="var(--gold)" strokeWidth="1" aria-hidden>
      <path d="M1 209V57a55 55 0 0 1 110 0v152Z" />
      <path d="M9 209V70a26 26 0 0 1 52 0v139M21 209v-45a14 14 0 0 1 28 0" />
      <circle cx="74" cy="37" r="15" fill="var(--gold)" stroke="none" />
      <path d="M80 209C76 160 78 110 104 52" stroke="var(--action)" />
      {[[99, 66, 200], [97, 72, -70], [88, 94, 215], [87, 100, -55], [81, 124, 220], [81, 130, -40], [79, 154, 225], [79, 160, -35]].map(([x, y, r]) => (
        <path key={`${x}-${y}-${r}`} d={leaf} transform={`translate(${x} ${y}) rotate(${r})`} fill="var(--action)" stroke="none" opacity="0.75" />
      ))}
    </svg>
  );
}

function Ring({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const c = 2 * Math.PI * 60;
  return (
    <div className="relative size-36 shrink-0" role="img" aria-label={`${pct}% done, ${done} of ${total} tasks`}>
      <svg viewBox="0 0 136 136" className="size-full -rotate-90" fill="none" strokeWidth="9">
        <circle cx="68" cy="68" r="60" stroke="var(--track)" />
        {pct > 0 && <circle cx="68" cy="68" r="60" stroke="var(--action)" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="ring-fill" style={{ "--ring-from": c } as React.CSSProperties} />}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-3xl tabular-nums">{pct}%</span>
        <span className="text-xs text-muted-foreground">{done} of {total} tasks</span>
      </div>
    </div>
  );
}

const card = "rounded-xl border border-border bg-card p-5";

export function HomeView({ date, greeting, name, dayIndex, tasks, week, next, viewAll, createHref }: {
  date: string; greeting: string; name: string; dayIndex: number; tasks: HomeTask[]; week: Week;
  next: HomeTask | null; viewAll: string; createHref: string | null;
}) {
  const total = week.done + week.active + week.upcoming;
  return (
    <div className="fade">
      <div className="grid min-[1100px]:min-h-[calc(100dvh-var(--topbar-height)-3rem)] gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <header className="flex items-start justify-between gap-6">
            <div className="pt-4">
              <p className="section-label">{date}</p>
              <h1 className="mt-4 font-display text-[40px] leading-[1.1] md:text-[60px]">{greeting}, {name}</h1>
              <span className="mt-4 block h-0.5 w-10 bg-gold" aria-hidden />
              <p className="mt-4 font-display text-2xl text-muted-foreground">{LINES[dayIndex % LINES.length]}</p>
            </div>
            <Arch />
          </header>

          <section className={card} aria-labelledby="today">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="today" className="font-display text-[28px] leading-8">Your tasks today</h2>
              <Link href={viewAll} className="inline-flex items-center gap-2 text-sm text-primary hover:underline">View all <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden /></Link>
            </div>
            {tasks.length ? <TaskList tasks={tasks} /> : (
              <div className="border-t border-border py-12 text-center">
                <p className="font-display text-xl">Nothing due today</p>
                <p className="mt-1 text-sm text-muted-foreground">Tasks assigned to you that are due soon or high priority show up here.</p>
                {createHref && <Link href={createHref} className="mt-4 inline-block text-sm text-primary underline underline-offset-4">Create a task</Link>}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4 min-[1100px]:border-l min-[1100px]:border-border min-[1100px]:pl-6">
          <section className={card} aria-labelledby="week">
            <div className="flex items-center justify-between"><h2 id="week" className="font-display text-2xl">This week</h2><Ornament className="size-6" /></div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Ring done={week.done} total={total} />
              <dl className="space-y-2 border-l border-border pl-3">
                {([[week.done, "completed", "text-primary"], [week.active, "in progress", "text-gold-text"], [week.upcoming, "upcoming", ""]] as const).map(([n, label, colour]) => (
                  <div key={label} className="flex items-baseline gap-3"><dd className={`w-6 font-display text-3xl tabular-nums ${colour}`}>{n}</dd><dt className="whitespace-nowrap text-sm text-muted-foreground">{label}</dt></div>
                ))}
              </dl>
            </div>
            <blockquote className="mt-5 border-t border-border pt-4 font-display text-xl italic text-muted-foreground">“{QUOTES[dayIndex % QUOTES.length]}”</blockquote>
            <p className="section-label mt-4 flex items-center gap-4"><span className="h-0.5 w-8 bg-gold" aria-hidden />A brighter you</p>
          </section>

          <section className={card} aria-labelledby="next">
            <div className="flex items-center justify-between"><h2 id="next" className="font-display text-2xl">Next up</h2><Sun className="size-6 text-gold" strokeWidth={1.25} aria-hidden /></div>
            {next ? (
              <div className="mt-4 rounded-md bg-soft-green p-4">
                <div className="flex gap-3">
                  <FileText className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
                  <div className="min-w-0"><Link href={`/w/${next.slug}/tasks/${next.id}`} className="block truncate hover:underline">{next.title}</Link><Place t={next} /></div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 pl-8"><span className={`text-sm ${next.urgent ? "text-urgent" : "text-muted-foreground"}`}>{next.due}</span><StartButton t={next} /></div>
              </div>
            ) : <p className="mt-3 text-sm text-muted-foreground">Nothing waiting for you. Enjoy the space.</p>}
          </section>

          <div className="py-10 text-center">
            <p className="font-display text-sm uppercase leading-6 tracking-[0.3em] text-muted-foreground">Better work<br />brighter days</p>
            <div className="mt-4 flex items-center justify-center gap-2" aria-hidden><span className="h-px w-10 bg-gold" /><Ornament className="size-7" /><span className="h-px w-10 bg-gold" /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
