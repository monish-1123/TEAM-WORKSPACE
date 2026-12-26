import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, monthDays } from "@/lib/dates";

export type CalendarTask = { id: string; title: string; href: string; due: string | null; done: boolean };

const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
const arrow = "grid size-8 place-items-center rounded-md hover:bg-accent pointer-coarse:size-10";

/** A month of tasks by due date; on a phone the days that have any, as a list. `link` gives the address of another month. */
export function TaskCalendar({ tasks, month, today, link }: { tasks: CalendarTask[]; month: string; today: string; link: (month: string) => string }) {
  const byDay = new Map<string, CalendarTask[]>();
  for (const t of tasks) if (t.due) byDay.set(t.due, [...(byDay.get(t.due) ?? []), t]);
  const days = monthDays(month);
  const busy = days.filter((d) => d.startsWith(month) && byDay.has(d));
  const undated = tasks.filter((t) => !t.due).length;
  const item = (t: CalendarTask) => {
    const late = !t.done && t.due! < today;
    return <li key={t.id}><Link href={t.href} title={t.title} className={`block truncate rounded px-1.5 py-0.5 text-xs hover:underline max-sm:py-2 max-sm:text-sm ${t.done ? "text-ink-3 line-through" : late ? "bg-tag-red text-tag-red-fg" : "bg-tag-blue text-tag-blue-fg"}`}>{t.title}{late && <span className="sr-only"> (overdue)</span>}</Link></li>;
  };
  return (
    <section aria-label="Calendar" className="space-y-3">
      <div className="flex items-center gap-1">
        <Link href={link(addMonths(month, -1))} aria-label="Previous month" className={arrow}><ChevronLeft className="size-4" aria-hidden /></Link>
        <h2 className="min-w-36 text-center text-sm font-medium">{day(month + "-01", { month: "long", year: "numeric" })}</h2>
        <Link href={link(addMonths(month, 1))} aria-label="Next month" className={arrow}><ChevronRight className="size-4" aria-hidden /></Link>
        {!today.startsWith(month) && <Link href={link(today.slice(0, 7))} className="ml-2 rounded-md border border-border px-2.5 py-1 text-sm hover:bg-accent">Today</Link>}
      </div>
      <div className="hidden overflow-hidden rounded-lg border border-line sm:block">
        <div className="grid grid-cols-7 border-b border-line text-xs text-ink-2" aria-hidden>{days.slice(0, 7).map((d) => <span key={d} className="px-2 py-1.5">{day(d, { weekday: "short" })}</span>)}</div>
        <ol className="grid grid-cols-7">
          {days.map((d, i) => (
            <li key={d} className={`min-h-24 min-w-0 space-y-1 border-line p-1.5 ${i % 7 ? "border-l" : ""} ${i > 6 ? "border-t" : ""} ${d.startsWith(month) ? "" : "bg-sunken"}`}>
              <time dateTime={d} aria-label={day(d, { day: "numeric", month: "long" })} aria-current={d === today ? "date" : undefined}
                className={`inline-grid size-6 place-items-center rounded-full text-xs tabular-nums ${d === today ? "bg-primary font-medium text-primary-foreground" : d.startsWith(month) ? "" : "text-ink-3"}`}>{Number(d.slice(8))}</time>
              {byDay.has(d) && <ul className="space-y-1">{byDay.get(d)!.map(item)}</ul>}
            </li>
          ))}
        </ol>
      </div>
      <ol className="space-y-4 sm:hidden">
        {busy.map((d) => <li key={d}><h3 className={`mb-1 text-xs ${d === today ? "font-medium" : "text-ink-2"}`}>{day(d, { weekday: "long", day: "numeric", month: "short" })}{d === today && " · today"}</h3><ul className="space-y-1">{byDay.get(d)!.map(item)}</ul></li>)}
        {!busy.length && <li className="text-sm text-ink-2">Nothing due this month.</li>}
      </ol>
      {undated > 0 && <p className="text-xs text-ink-2">{undated === 1 ? "1 task has" : `${undated} tasks have`} no date, so {undated === 1 ? "it is" : "they are"} only in the list.</p>}
    </section>
  );
}
