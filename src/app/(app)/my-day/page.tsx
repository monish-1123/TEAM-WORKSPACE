import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ProgressEditor } from "@/components/progress-editor";
import { card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { addDays, checkinStreak, daysUntil, todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { getMyWorkspaces, PERSONAL } from "@/lib/workspaces";
import type { DailyCheckin, Status } from "@/lib/types";
import { CheckinForm } from "./checkin-form";

export const metadata = { title: "My day" };

type Row = { progress: number; status: Status; note: string; tasks: { id: string; title: string; due_date: string | null } };

function greeting(tz: string) {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function MyDayPage() {
  const { user, profile } = await requireUser();
  const tz = profile.timezone;
  const today = todayIn(tz);
  const supabase = await createClient();
  const own = (await getMyWorkspaces(user.id)).find((m) => m.workspace.slug === PERSONAL)?.workspace.id ?? user.id; // someone without a personal space has no tasks here
  const weekAgo = `${addDays(today, -7)}T00:00:00Z`;
  const [a, c, u] = await Promise.all([
    supabase.from("task_assignees").select("progress, status, note, tasks!inner(id, title, due_date, archived, workspace_id)").eq("user_id", user.id).eq("tasks.workspace_id", own).eq("tasks.archived", false).neq("status", "done"),
    supabase.from("daily_checkins").select("*").eq("user_id", user.id).gte("day", addDays(today, -60)).order("day", { ascending: false }),
    supabase.from("task_updates").select("status, created_at, tasks!inner(workspace_id)").eq("user_id", user.id).eq("tasks.workspace_id", own).gte("created_at", weekAgo),
  ]);
  const rows = (a.data ?? []) as unknown as Row[];
  const checkins = (c.data ?? []) as DailyCheckin[];
  const updates = (u.data ?? []) as { status: Status | null }[];
  const todays = checkins.find((k) => k.day === today) ?? null;
  const yesterday = checkins.find((k) => k.day === addDays(today, -1));

  const overdue: Row[] = [], dueToday: Row[] = [], upcoming: Row[] = [];
  for (const r of rows) {
    const d = r.tasks.due_date ? daysUntil(r.tasks.due_date, tz) : null;
    if (d !== null && d < 0) overdue.push(r);
    else if (d === 0) dueToday.push(r);
    else if (r.status === "in_progress" || (d !== null && d <= 7)) upcoming.push(r);
  }

  const weekStart = addDays(today, -6);
  const focus = checkins.filter((k) => k.day >= weekStart).reduce((s, k) => s + k.focus_minutes, 0);
  const stats = [
    ["Check-in streak", `${checkinStreak(checkins.map((k) => k.day), today)} d`],
    ["Focus this week", `${focus} min`],
    ["Updates this week", String(updates.length)],
    ["Completed this week", String(updates.filter((x) => x.status === "done").length)],
  ];
  const groups = [["Overdue", overdue], ["Due today", dueToday], ["In progress and next 7 days", upcoming]] as const;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title">{greeting(tz)}, {profile.full_name.split(" ")[0] || "there"}</h1>
        <p className="font-mono text-xs text-ink-3">{new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "full" }).format(new Date())}</p>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className={`${card} p-4`}>
            <dt className="text-xs text-ink-2">{k}</dt>
            <dd className="mt-1 font-mono text-2xl tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      {yesterday?.blockers && (
        <p className={`${card} border-warn/40 p-4 text-sm`}>
          <span className="font-medium">Still blocked?</span> <span className="text-ink-2">Yesterday you wrote: {yesterday.blockers}</span>
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Today&apos;s check-in</h2>
        <div className={`${card} p-5`}><CheckinForm key={todays?.updated_at ?? "new"} checkin={todays} /></div>
      </section>

      <section className="space-y-6">
        <h2 className="text-sm font-medium">My tasks</h2>
        {rows.length === 0 && <EmptyState title="Nothing to do" hint="Tasks from your personal space show up here. Team tasks are on Home and Upcoming." />}
        {groups.map(([label, list]) => list.length > 0 && (
          <div key={label} className="space-y-2">
            <h3 className="text-xs text-ink-2">{label} <span className="font-mono text-ink-3">{list.length}</span></h3>
            <ul className={`divide-y divide-line border-y border-line`}>
              {list.map((r) => (
                <li key={r.tasks.id} className="space-y-3 p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/w/${PERSONAL}/tasks/${r.tasks.id}`} className="truncate text-sm font-medium hover:underline">{r.tasks.title}</Link>
                    {r.tasks.due_date && <span className="shrink-0 font-mono text-xs text-ink-3">{r.tasks.due_date}</span>}
                  </div>
                  <ProgressEditor taskId={r.tasks.id} userId={user.id} progress={r.progress} status={r.status} note={r.note} compact />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
