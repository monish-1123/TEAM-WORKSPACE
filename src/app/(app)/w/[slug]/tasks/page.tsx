import Link from "next/link";
import { format } from "date-fns";
import { CalendarDays, Columns3, List, Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TaskBoard, type BoardTask } from "@/components/task-board";
import { TaskCalendar } from "@/components/task-calendar";
import { TaskRows } from "@/components/task-rows";
import { btnPrimary, btnQuiet } from "@/components/ui";
import { ViewTabLink } from "@/components/view-tabs";
import { canCreateTasks, requireWs } from "@/lib/workspaces";
import { daysUntil, dueTone, monthDays, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { currentTasks, facesOf, LISTED, soonestFirst, type ListedTask } from "@/lib/task-list";

export const metadata = { title: "Tasks" };

const tabs = [
  { key: "all", label: "All" },
  { key: "mine", label: "Assigned to me" },
  { key: "overdue", label: "Overdue" },
  { key: "done", label: "Done" },
  { key: "archived", label: "Archived" },
];

const PART = 100; // tasks on one page of Done or Archived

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
  const paged = view !== "calendar" && (tab === "done" || tab === "archived");
  const part = paged ? Math.max(1, Math.trunc(Number(sp.page)) || 1) : 1;
  let query = supabase.from("task_overview").select(LISTED).eq("workspace_id", workspace.id).eq("archived", tab === "archived").order("user_id", { referencedTable: "task_assignees" });
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  if (tab === "done") query = query.eq("finished", true);
  if (tab === "overdue") query = query.eq("finished", false).lt("due_date", today);
  if (view === "calendar") {
    const days = monthDays(month);
    query = query.or(`and(due_date.gte.${days[0]},due_date.lte.${days.at(-1)}),and(due_date.is.null,finished.is.false)`);
  } else if (!paged && !q) query = query.or(currentTasks());
  query = paged
    ? query.order("worked_at", { ascending: false, nullsFirst: false }).order("id").range((part - 1) * PART, part * PART) // one more than fits, to know if there are older ones
    : query.order("created_at", { ascending: false });
  const [t, s] = await Promise.all([query, supabase.from("spaces").select("id, name, color").eq("workspace_id", workspace.id)]);
  if (t.error) return <EmptyState title="Couldn't load tasks" hint={t.error.message} />;

  const personal = workspace.kind === "personal"; // every task in there is your own, so who it is for says nothing
  const spaces = new Map((s.data ?? []).map((x) => [x.id as string, { name: x.name as string, color: x.color as string }]));
  const found = t.data as unknown as ListedTask[];
  const tasks = paged ? found.slice(0, PART) : found.filter((x) => tab !== "mine" || x.task_assignees.some((r) => r.user_id === user.id)).sort(soonestFirst);
  const faces = personal ? undefined : facesOf(tasks);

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
        <TaskCalendar month={month} today={today} link={(m) => link({ month: m })} tasks={tasks.map((x) => ({ id: x.id, title: x.title, href: `/w/${slug}/tasks/${x.id}`, due: x.due_date, done: x.finished }))} />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks here" hint={tab === "all" && !q ? (canCreateTasks(workspace, role) ? "Create the first one." : "Admins can create one.") : "Nothing matches this filter."} />
      ) : view === "board" ? (
        <TaskBoard me={user.id} tasks={tasks.map((x): BoardTask => {
          const all = x.task_assignees, own = all.find((r) => r.user_id === user.id);
          return {
            id: x.id, title: x.title, href: `/w/${slug}/tasks/${x.id}`, priority: x.priority, due: x.due_date && format(new Date(x.due_date + "T00:00:00"), "d MMM"), tone: x.due_date && !x.finished ? dueTone(daysUntil(x.due_date, tz)) : "neutral",
            place: x.space_id ? spaces.get(x.space_id) : undefined, mine: own ?? null, others: all.filter((r) => r !== own).map((r) => r.status), faces: faces?.get(x.id) ?? [],
          };
        })} />
      ) : (
        <ul className={"stagger divide-y divide-line border-y border-line"}>
          <TaskRows slug={slug} tasks={tasks} tz={tz} faces={faces} spaces={spaces} />
          {canCreateTasks(workspace, role) && <li><Link href={`/w/${slug}/tasks/new`} className="flex h-[var(--row-h)] items-center gap-1.5 px-2.5 text-sm text-subtle-foreground hover:bg-sunken"><Plus className="size-4" aria-hidden /> New</Link></li>}
        </ul>
      )}
      {(part > 1 || found.length > PART) && paged && (
        <nav className="flex gap-2" aria-label="More tasks">
          {part > 1 && <Link href={link({ page: String(part - 1) })} className={btnQuiet}>Newer</Link>}
          {found.length > PART && <Link href={link({ page: String(part + 1) })} className={btnQuiet}>Older</Link>}
        </nav>
      )}
      {!paged && found.length === 1000 && <p className="text-sm text-ink-2">Only the newest 1,000 tasks are shown. Archive what is no longer needed, or search for a task.</p>}
    </div>
  );
}
