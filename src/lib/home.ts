import { addDays, daysUntil, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Priority, Status } from "@/lib/types";
import { getMyWorkspaces } from "@/lib/workspaces";
import type { HomeTask } from "@/components/home/home-tasks";

type Row = {
  status: Status; progress: number; note: string; updated_at: string;
  tasks: { id: string; title: string; priority: Priority; due_date: string | null; workspace_id: string; space_id: string | null };
};

const RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/** The signed-in person's own assignments across all their workspaces. RLS still decides what is visible. */
export async function getHome(userId: string, tz: string) {
  const supabase = await createClient();
  const zone = tz || "UTC";
  const [mine, spaces, workspaces] = await Promise.all([
    supabase.from("task_assignees").select("status, progress, note, updated_at, tasks!inner(id, title, priority, due_date, workspace_id, space_id)").eq("user_id", userId).eq("tasks.archived", false),
    supabase.from("spaces").select("id, name").is("deleted_at", null),
    getMyWorkspaces(userId),
  ]);
  const rows = (mine.data ?? []) as unknown as Row[];
  const ws = new Map(workspaces.map((w) => [w.workspace.id, w.workspace]));
  const spaceName = new Map((spaces.data ?? []).map((s) => [s.id as string, s.name as string]));

  const now = new Date();
  const today = todayIn(zone);
  const monday = addDays(today, -((new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7));
  const format = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", ...o });

  const open = rows.filter((r) => r.status !== "done" && ws.has(r.tasks.workspace_id))
    .sort((a, b) => (a.tasks.due_date ?? "9999").localeCompare(b.tasks.due_date ?? "9999") || RANK[a.tasks.priority] - RANK[b.tasks.priority]);
  const toTask = (r: Row): HomeTask => {
    const x = r.tasks, days = x.due_date ? daysUntil(x.due_date, zone) : null;
    const due = days === null ? (x.priority === "urgent" || x.priority === "high" ? `${x.priority === "urgent" ? "Urgent" : "High"} priority` : "No date")
      : days < 0 ? "Overdue" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : format(x.due_date!, { day: "numeric", month: "short" });
    return {
      id: x.id, userId, title: x.title, slug: ws.get(x.workspace_id)!.slug, workspace: ws.get(x.workspace_id)!.name,
      space: x.space_id ? spaceName.get(x.space_id) ?? null : null, priority: x.priority, status: r.status, progress: r.progress, note: r.note,
      due, urgent: (days !== null && days <= 0) || x.priority === "urgent",
    };
  };
  const soon = open.filter((r) => (r.tasks.due_date && daysUntil(r.tasks.due_date, zone) <= 1) || r.tasks.priority === "urgent" || r.tasks.priority === "high");
  const hour = Number(now.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: zone }));

  return {
    date: now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric", timeZone: zone }),
    greeting: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
    dayIndex: Math.floor(Date.parse(today) / 86_400_000),
    tasks: soon.map(toTask),
    open: open.map(toTask),
    next: open[0] ? toTask(open[0]) : null,
    week: {
      done: rows.filter((r) => r.status === "done" && r.updated_at.slice(0, 10) >= monday).length,
      active: open.filter((r) => r.status !== "todo").length,
      upcoming: open.filter((r) => r.status === "todo").length,
    },
  };
}
