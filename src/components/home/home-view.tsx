import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PERSONAL } from "@/lib/workspaces-client";
import { TaskList, type HomeTask } from "./home-tasks";

export type Week = { done: number; active: number; upcoming: number };

const h2 = "text-sm font-medium";
const head = "flex items-center justify-between gap-3 border-b border-border pb-1.5";

export function HomeView({ date, tasks, week }: { date: string; tasks: HomeTask[]; week: Week }) {
  const total = week.done + week.active + week.upcoming;
  const late = tasks.filter((t) => t.days !== null && t.days < 0).length, today = tasks.filter((t) => t.days === 0).length;
  const due = [late && `${late} overdue`, today && `${today} due today`].filter(Boolean).join(", ");
  const pct = total ? Math.round((week.done / total) * 100) : 0;
  return (
    <div className="fade max-w-(--doc-width) space-y-8">
      <h1 className="page-title">{date}</h1>

      <section aria-labelledby="tasks">
        <div className="mb-2 flex items-end justify-between gap-3">
          <div>
            <h2 id="tasks" className={h2}>Your tasks</h2>
            {tasks.length > 0 && <p className={`text-sm ${due ? "text-urgent" : "text-muted-foreground"}`}>{due || "Nothing is due today. Here is what's next."}</p>}
          </div>
          <Link href="/my-tasks" className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">View all <ArrowRight className="size-3.5" strokeWidth={1.5} aria-hidden /></Link>
        </div>
        {tasks.length ? <TaskList tasks={tasks} limit={Math.max(5, late + today)} start /> : (
          <div className="border-y border-border px-2 py-6">
            <p className="font-medium">Nothing to do</p>
            <p className="mt-1 text-sm text-muted-foreground">Your personal tasks and the ones your teams assign to you show up here.</p>
            <Link href={`/w/${PERSONAL}/tasks/new`} className="mt-3 inline-block text-sm text-link underline underline-offset-4">Create a personal task</Link>
          </div>
        )}
      </section>

      <section aria-labelledby="week">
        <div className={head}>
          <h2 id="week" className={h2}>This week</h2>
          <span className="text-xs text-muted-foreground">{week.done} of {total} tasks</span>
        </div>
        <dl className="divide-y divide-border border-b border-border text-sm">
          {([[week.done, "Completed", "bg-dot-green"], [week.active, "In progress", "bg-dot-blue"], [week.upcoming, "Upcoming", "bg-dot-grey"]] as const).map(([n, label, dot]) => (
            <div key={label} className="flex justify-between px-2 py-1.5"><dt className="flex items-center gap-2 text-muted-foreground"><span className={`size-2 rounded-full ${dot}`} aria-hidden />{label}</dt><dd className="tabular-nums">{n}</dd></div>
          ))}
        </dl>
        <div className="mt-3 flex items-center gap-2" role="img" aria-label={`${pct}% done, ${week.done} of ${total} tasks, ${week.active} in progress`}>
          <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-track"><div className="bg-dot-green" style={{ width: `${pct}%` }} /><div className="bg-dot-blue" style={{ width: `${total ? (week.active / total) * 100 : 0}%` }} /></div>
          <span className="text-xs tabular-nums text-muted-foreground">{pct}%</span>
        </div>
      </section>
    </div>
  );
}
