import Link from "next/link";
import { format } from "date-fns";
import { CalendarDays, Columns3, List, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TaskBoard, type BoardTask } from "@/components/task-board";
import { TaskCalendar } from "@/components/task-calendar";
import { TaskRows, type Face } from "@/components/task-rows";
import { btnPrimary } from "@/components/ui";
import { ViewTabLink } from "@/components/view-tabs";
import { canCreateTasks, requireWs } from "@/lib/workspaces";
import { daysUntil, dueTone, isOverdue, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { finished, openFirst } from "@/lib/task-column";
import type { Profile, Status, TaskOverview } from "@/lib/types";

export const metadata = { title: "Tasks" };

const tabs = [
  { key: "all", label: "All" },
  { key: "mine", label: "Assigned to me" },
  { key: "overdue", label: "Overdue" },
  { key: "done", label: "Done" },
  { key: "archived", label: "Archived" },
];

const views = [["list", "List", List], ["board", "Board", Columns3], ["calendar", "Calendar", CalendarDays]] as const;

export default async function TasksPage({ params, searchParams }: PageProps<"/w/[slug]/tasks">) {
  const { slug } = await params;
  const sp = await searchParams;
  const tab = tabs.some((t) => t.key === sp.tab) ? (sp.tab as string) : "all";
  const view = views.find(([v]) => v === sp.view)?.[0] ?? "list";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const { user, profile, workspace, role } = await requireWs(slug);
  const tz = profile.timezone;
  const today = todayIn(tz);
  const month = typeof sp.month === "string" && /^2\d{3}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : today.slice(0, 7);
  // the address with one thing changed; what is not the normal choice stays in it
  const link = (change: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ view, tab, q, month, ...change }).filter(([k, v]) => v && v !== { view: "list", tab: "all", month: today.slice(0, 7) }[k]));
    return `/w/${slug}/tasks${p.size ? `?${p}` : ""}`;
  };
  const supabase = await createClient();
  const [t, a, p, s] = await Promise.all([
    supabase.from("task_overview").select("*").eq("workspace_id", workspace.id).eq("archived", tab === "archived").order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("task_assignees").select("task_id, user_id, status, progress, note, tasks!inner(workspace_id)").eq("tasks.workspace_id", workspace.id).order("user_id"),
    supabase.from("profiles").select("id, full_name, avatar_url"),
    supabase.from("spaces").select("id, name, color").eq("workspace_id", workspace.id),
  ]);
  if (t.error) return <EmptyState title="Couldn't load tasks" hint={t.error.message} />;

  const personal = workspace.kind === "personal"; // every task in there is your own, so who it is for says nothing
  const people = new Map(((p.data ?? []) as Pick<Profile, "id" | "full_name" | "avatar_url">[]).map((x) => [x.id, x]));
  const spaces = new Map((s.data ?? []).map((x) => [x.id as string, { name: x.name as string, color: x.color as string }]));
  const faces = new Map<string, Face[]>();
  if (!personal) for (const r of a.data ?? []) faces.set(r.task_id, [...(faces.get(r.task_id) ?? []), { id: r.user_id, name: people.get(r.user_id)?.full_name ?? "?", url: people.get(r.user_id)?.avatar_url ?? null, progress: r.progress }]);
  const parts = new Map<string, { user_id: string; status: Status; progress: number; note: string }[]>();
  for (const r of a.data ?? []) parts.set(r.task_id, [...(parts.get(r.task_id) ?? []), r]);

  const tasks = (t.data as TaskOverview[]).filter((x) => {
    if (q && !x.title.toLowerCase().includes(q)) return false;
    if (tab === "mine") return faces.get(x.id)?.some((f) => f.id === user.id);
    if (tab === "overdue") return !finished(x) && isOverdue(x.due_date, tz);
    if (tab === "done") return finished(x);
    return true;
  }).sort(openFirst);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Tasks</h1>
        {canCreateTasks(workspace, role) && <Link href={`/w/${slug}/tasks/new`} className={btnPrimary}><Plus className="size-4" strokeWidth={1.5} /> New task</Link>}
      </div>
      <nav className="flex gap-1" aria-label="View">
        {views.map(([v, label, Icon]) => <ViewTabLink key={v} group="view" active={view === v} href={link({ view: v })}><Icon className="size-4" strokeWidth={1.5} aria-hidden />{label}</ViewTabLink>)}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1" aria-label="Task filter">
          {tabs.filter((x) => !personal || x.key !== "mine").map((x) => (
            <ViewTabLink key={x.key} group="tasks" active={tab === x.key} href={link({ tab: x.key })}>
              {x.label}
            </ViewTabLink>
          ))}
        </nav>
        <form action={`/w/${slug}/tasks`}>
          <input type="hidden" name="tab" value={tab} />
          {view !== "list" && <input type="hidden" name="view" value={view} />}
          <input name="q" defaultValue={q} placeholder="Search" aria-label="Search tasks" className="h-8 w-40 rounded-lg border border-line bg-surface px-3 text-sm transition-[width] duration-[var(--dur-panel)] ease-[var(--ease-out)] focus:w-64 max-sm:focus:w-full" />
        </form>
      </div>

      {view === "calendar" ? (
        <TaskCalendar month={month} today={today} link={(m) => link({ month: m })} tasks={tasks.map((x) => ({ id: x.id, title: x.title, href: `/w/${slug}/tasks/${x.id}`, due: x.due_date, done: finished(x) }))} />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks here" hint={tab === "all" && !q ? (canCreateTasks(workspace, role) ? "Create the first one." : "Admins can create one.") : "Nothing matches this filter."} />
      ) : view === "board" ? (
        <TaskBoard me={user.id} tasks={tasks.map((x): BoardTask => {
          const all = parts.get(x.id) ?? [], own = all.find((r) => r.user_id === user.id);
          return {
            id: x.id, title: x.title, href: `/w/${slug}/tasks/${x.id}`, priority: x.priority, due: x.due_date && format(new Date(x.due_date + "T00:00:00"), "d MMM"), tone: x.due_date && !finished(x) ? dueTone(daysUntil(x.due_date, tz)) : "neutral",
            place: x.space_id ? spaces.get(x.space_id) : undefined, mine: own ?? null, others: all.filter((r) => r !== own).map((r) => r.status), faces: faces.get(x.id) ?? [],
          };
        })} />
      ) : (
        <ul className={"stagger divide-y divide-line border-y border-line"}>
          <TaskRows slug={slug} tasks={tasks} tz={tz} faces={faces} spaces={spaces} />
          {canCreateTasks(workspace, role) && <li><Link href={`/w/${slug}/tasks/new`} className="flex h-[var(--row-h)] items-center gap-1.5 px-2.5 text-sm text-subtle-foreground hover:bg-sunken"><Plus className="size-4" aria-hidden /> New</Link></li>}
        </ul>
      )}
    </div>
  );
}
