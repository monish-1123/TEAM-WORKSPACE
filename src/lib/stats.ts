import { addDays, checkinStreak, daysUntil, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Status, TaskOverview } from "@/lib/types";

type AssigneeRow = { task_id: string; user_id: string; status: Status; progress: number; updated_at: string };
type UpdateRow = { id: number; task_id: string; user_id: string; progress: number | null; status: Status | null; created_at: string };
type PersonLite = Pick<Profile, "id" | "full_name" | "avatar_url">;

const avg = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : 0);
const isFinished = (t: TaskOverview) => t.assignee_count > 0 && t.done_count === t.assignee_count;
const dayIn = (iso: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso));

export type MemberStat = {
  id: string; name: string; avatar_url: string | null;
  open: number; done30: number; avgProgress: number; updates7: number; streak: number | null;
};

export async function getDashboard(wsId: string, viewerId: string, isAdmin: boolean, tz: string) {
  const supabase = await createClient();
  const today = todayIn(tz);
  const since30 = `${addDays(today, -30)}T00:00:00Z`;
  const [t, a, u, p, c] = await Promise.all([
    supabase.from("task_overview").select("*").eq("workspace_id", wsId).eq("archived", false),
    supabase.from("task_assignees").select("task_id, user_id, status, progress, updated_at"),
    supabase.from("task_updates").select("id, task_id, user_id, progress, status, created_at").gte("created_at", since30).order("created_at", { ascending: false }).limit(2000),
    supabase.from("workspace_members").select("profiles(id, full_name, avatar_url)").eq("workspace_id", wsId),
    supabase.from("daily_checkins").select("user_id, day").gte("day", addDays(today, -60)),
  ]);

  const tasks = (t.data ?? []) as TaskOverview[];
  const live = new Set(tasks.map((x) => x.id));
  const assignees = ((a.data ?? []) as AssigneeRow[]).filter((r) => live.has(r.task_id));
  const updates = ((u.data ?? []) as UpdateRow[]).filter((x) => live.has(x.task_id));
  const people = (p.data ?? []).map((r) => r.profiles as unknown as PersonLite | null).filter((x): x is PersonLite => !!x);
  const checkins = (c.data ?? []) as { user_id: string; day: string }[];
  const byId = new Map(people.map((x) => [x.id, x]));
  const titles = new Map(tasks.map((x) => [x.id, x.title]));

  const open = tasks.filter((x) => !isFinished(x));
  const overdue = open.filter((x) => x.due_date && daysUntil(x.due_date, tz) < 0);
  const dueWeek = open.filter((x) => { const d = x.due_date ? daysUntil(x.due_date, tz) : null; return d !== null && d >= 0 && d <= 7; });
  const cut7 = Date.now() - 7 * 86_400_000;
  const cut30 = Date.now() - 30 * 86_400_000;
  const done7 = assignees.filter((r) => r.status === "done" && Date.parse(r.updated_at) >= cut7).length;

  const statusCounts: Record<Status, number> = { todo: 0, in_progress: 0, blocked: 0, done: 0 };
  for (const r of assignees) statusCounts[r.status]++;

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const perDay = new Map(days.map((d) => [d, 0]));
  for (const x of updates) { const d = dayIn(x.created_at, tz); if (perDay.has(d)) perDay.set(d, perDay.get(d)! + 1); }
  const activity = days.map((day) => ({ day, count: perDay.get(day)! }));

  const streakOf = (uid: string) => checkinStreak(checkins.filter((k) => k.user_id === uid).map((k) => k.day), today);
  const members: MemberStat[] = people.map((m) => {
    const mine = assignees.filter((r) => r.user_id === m.id);
    const openRows = mine.filter((r) => r.status !== "done");
    return {
      id: m.id, name: m.full_name || "Unnamed", avatar_url: m.avatar_url,
      open: openRows.length,
      done30: mine.filter((r) => r.status === "done" && Date.parse(r.updated_at) >= cut30).length,
      avgProgress: avg(openRows.map((r) => r.progress)),
      updates7: updates.filter((x) => x.user_id === m.id && Date.parse(x.created_at) >= cut7).length,
      // check-ins are private: streak only for admins and the member themselves
      streak: isAdmin || m.id === viewerId ? streakOf(m.id) : null,
    };
  });

  const attention = [
    ...overdue.map((x) => ({ key: `o-${x.id}`, task_id: x.id, label: x.title, why: `overdue by ${-daysUntil(x.due_date!, tz)} d` })),
    ...assignees.filter((r) => r.status === "blocked").map((r) => ({ key: `b-${r.task_id}-${r.user_id}`, task_id: r.task_id, label: titles.get(r.task_id) ?? "Task", why: `blocked: ${byId.get(r.user_id)?.full_name ?? "someone"}` })),
  ];

  const feed = updates.slice(0, 15).map((x) => ({ ...x, who: byId.get(x.user_id), title: titles.get(x.task_id) ?? "a task" }));
  const me = members.find((m) => m.id === viewerId) ?? null;

  return {
    cards: { progress: avg(open.map((x) => x.overall_progress)), open: open.length, overdue: overdue.length, dueWeek: dueWeek.length, done7 },
    statusCounts, activity, members, attention, feed, me, error: t.error?.message,
  };
}
