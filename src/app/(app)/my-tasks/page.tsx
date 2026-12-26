import { CalendarDays, List } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TaskList } from "@/components/home/home-tasks";
import { TaskCalendar } from "@/components/task-calendar";
import { ViewTabLink } from "@/components/view-tabs";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { getHome } from "@/lib/home";

export const metadata = { title: "My tasks" };

// Every open task that is yours, from your own space and all your teams.
export default async function MyTasksPage({ searchParams }: PageProps<"/my-tasks">) {
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  const { open } = await getHome(user.id, profile.timezone);
  const today = todayIn(profile.timezone);
  const calendar = sp.view === "calendar";
  const month = typeof sp.month === "string" && /^2\d{3}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : today.slice(0, 7);
  return (
    <div className="space-y-6">
      <h1 className="page-title">My tasks</h1>
      <nav className="flex gap-1" aria-label="View">
        <ViewTabLink group="view" active={!calendar} href="/my-tasks"><List className="size-4" strokeWidth={1.5} aria-hidden />List</ViewTabLink>
        <ViewTabLink group="view" active={calendar} href="/my-tasks?view=calendar"><CalendarDays className="size-4" strokeWidth={1.5} aria-hidden />Calendar</ViewTabLink>
      </nav>
      {calendar ? (
        <TaskCalendar month={month} today={today} link={(m) => `/my-tasks?view=calendar&month=${m}`} tasks={open.map((t) => ({ id: t.id, title: t.title, href: `/w/${t.slug}/tasks/${t.id}`, due: t.date, done: false }))} />
      ) : open.length === 0 ? <EmptyState title="Nothing to do" hint="Your personal tasks and the ones your teams assign to you show here, soonest first." /> : (
        <section><TaskList tasks={open} /></section>
      )}
    </div>
  );
}
