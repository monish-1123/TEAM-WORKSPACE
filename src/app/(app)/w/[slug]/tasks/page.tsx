import Link from "next/link";
import { Plus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TaskRows, type Face } from "@/components/task-rows";
import { btnPrimary } from "@/components/ui";
import { ViewTabLink } from "@/components/view-tabs";
import { canCreateTasks, requireWs } from "@/lib/workspaces";
import { isOverdue } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Profile, TaskOverview } from "@/lib/types";

export const metadata = { title: "Tasks" };

const tabs = [
  { key: "all", label: "All" },
  { key: "mine", label: "Assigned to me" },
  { key: "overdue", label: "Overdue" },
  { key: "done", label: "Done" },
  { key: "archived", label: "Archived" },
];

export default async function TasksPage({ params, searchParams }: PageProps<"/w/[slug]/tasks">) {
  const { slug } = await params;
  const sp = await searchParams;
  const tab = tabs.some((t) => t.key === sp.tab) ? (sp.tab as string) : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const { user, profile, workspace, role } = await requireWs(slug);
  const tz = profile.timezone;
  const supabase = await createClient();
  const [t, a, p, s] = await Promise.all([
    supabase.from("task_overview").select("*").eq("workspace_id", workspace.id).eq("archived", tab === "archived").order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("task_assignees").select("task_id, user_id, tasks!inner(workspace_id)").eq("tasks.workspace_id", workspace.id),
    supabase.from("profiles").select("id, full_name, avatar_url"),
    supabase.from("spaces").select("id, name").eq("workspace_id", workspace.id),
  ]);
  if (t.error) return <EmptyState title="Couldn't load tasks" hint={t.error.message} />;

  const personal = workspace.kind === "personal"; // every task in there is your own, so who it is for says nothing
  const people = new Map(((p.data ?? []) as Pick<Profile, "id" | "full_name" | "avatar_url">[]).map((x) => [x.id, x]));
  const spaces = new Map((s.data ?? []).map((x) => [x.id as string, x.name as string]));
  const faces = new Map<string, Face[]>();
  if (!personal) for (const r of a.data ?? []) faces.set(r.task_id, [...(faces.get(r.task_id) ?? []), { id: r.user_id, name: people.get(r.user_id)?.full_name ?? "?", url: people.get(r.user_id)?.avatar_url ?? null }]);
  const finished = (x: TaskOverview) => x.assignee_count > 0 && x.done_count === x.assignee_count;

  const tasks = (t.data as TaskOverview[]).filter((x) => {
    if (q && !x.title.toLowerCase().includes(q)) return false;
    if (tab === "mine") return faces.get(x.id)?.some((f) => f.id === user.id);
    if (tab === "overdue") return !finished(x) && isOverdue(x.due_date, tz);
    if (tab === "done") return finished(x);
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Tasks</h1>
        {canCreateTasks(workspace, role) && <Link href={`/w/${slug}/tasks/new`} className={btnPrimary}><Plus className="size-4" strokeWidth={1.5} /> New task</Link>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1" aria-label="Task filter">
          {tabs.filter((x) => !personal || x.key !== "mine").map((x) => (
            <ViewTabLink key={x.key} group="tasks" active={tab === x.key} href={`/w/${slug}/tasks?tab=${x.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
              {x.label}
            </ViewTabLink>
          ))}
        </nav>
        <form action={`/w/${slug}/tasks`}>
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={q} placeholder="Search" aria-label="Search tasks" className="h-8 w-40 rounded-lg border border-line bg-surface px-3 text-sm transition-[width] duration-[var(--dur-panel)] ease-[var(--ease-out)] focus:w-64 max-sm:focus:w-full" />
        </form>
      </div>

      {tasks.length === 0 ? (
        <EmptyState title="No tasks here" hint={tab === "all" && !q ? (canCreateTasks(workspace, role) ? "Create the first one." : "Admins can create one.") : "Nothing matches this filter."} />
      ) : (
        <ul className={"stagger divide-y divide-line border-y border-line"}>
          <TaskRows slug={slug} tasks={tasks} tz={tz} faces={faces} spaces={spaces} />
          {canCreateTasks(workspace, role) && <li><Link href={`/w/${slug}/tasks/new`} className="flex h-[var(--row-h)] items-center gap-1.5 px-2.5 text-sm text-subtle-foreground hover:bg-sunken"><Plus className="size-4" aria-hidden /> New</Link></li>}
        </ul>
      )}
    </div>
  );
}
