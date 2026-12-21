import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { card } from "@/components/ui";
import { hasRole, requireWs } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";
import type { DailyCheckin, Profile } from "@/lib/types";

export const metadata = { title: "Member · Team Workspace" };

type Assigned = { progress: number; status: string; tasks: { id: string; title: string; due_date: string | null; archived: boolean } };
type Update = { id: number; progress: number | null; status: string | null; created_at: string; tasks: { id: string; title: string } | null };

export default async function MemberPage({ params }: PageProps<"/w/[slug]/members/[id]">) {
  const { id, slug } = await params;
  const { workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const isAdmin = hasRole(role, "admin");
  const [p, a, u, c] = await Promise.all([
    supabase.from("workspace_members").select("role, profiles(*)").eq("workspace_id", workspace.id).eq("user_id", id).maybeSingle(),
    supabase.from("task_assignees").select("progress, status, tasks!inner(id, title, due_date, archived, workspace_id)").eq("user_id", id).eq("tasks.archived", false).eq("tasks.workspace_id", workspace.id),
    supabase.from("task_updates").select("id, progress, status, created_at, tasks(id, title)").eq("user_id", id).order("created_at", { ascending: false }).limit(20),
    isAdmin ? supabase.from("daily_checkins").select("*").eq("user_id", id).order("day", { ascending: false }).limit(7) : Promise.resolve({ data: [] }),
  ]);
  const wsRole = (p.data as { role: string } | null)?.role;
  const member = ((p.data as unknown as { profiles: Profile | null } | null)?.profiles) ?? null;
  if (!member) notFound();
  const assigned = (a.data ?? []) as unknown as Assigned[];
  const taskIds = new Set(assigned.map((x) => x.tasks.id));
  const updates = ((u.data ?? []) as unknown as Update[]).filter((x) => x.tasks && taskIds.has(x.tasks.id));
  const checkins = (c.data ?? []) as DailyCheckin[];

  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        <Avatar name={member.full_name} url={member.avatar_url} size={56} />
        <div>
          <h1 className="text-xl font-medium tracking-tight">{member.full_name}</h1>
          <p className="text-sm text-ink-2">
            {member.club_position ?? "No position yet"} · {wsRole} · joined {format(new Date(member.joined_on + "T00:00:00"), "d MMM yyyy")}
            {member.github_username && <> · <span className="font-mono">@{member.github_username}</span></>}
          </p>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Assigned tasks</h2>
        {assigned.length === 0 ? <EmptyState title="No tasks assigned" /> : (
          <ul className={`${card} divide-y divide-line`}>
            {assigned.map((r) => (
              <li key={r.tasks.id} className="space-y-2 p-4">
                <Link href={`/w/${slug}/tasks/${r.tasks.id}`} className="text-sm font-medium hover:underline">{r.tasks.title}</Link>
                <ProgressBar value={r.progress} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Recent activity</h2>
        {updates.length === 0 ? <EmptyState title="No activity yet" /> : (
          <ul className={`${card} divide-y divide-line`}>
            {updates.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-4 p-4 text-sm">
                <span className="min-w-0 truncate">
                  {x.tasks?.title ?? "Task"} <span className="text-ink-2">· {x.status?.replace("_", " ")} · {x.progress}%</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-ink-3">{formatDistanceToNow(new Date(x.created_at), { addSuffix: true })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdmin && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Last 7 check-ins <span className="font-normal text-ink-3">(admins only)</span></h2>
          {checkins.length === 0 ? <EmptyState title="No check-ins yet" /> : (
            <ul className={`${card} divide-y divide-line`}>
              {checkins.map((k) => (
                <li key={k.day} className="space-y-1 p-4 text-sm">
                  <p className="font-mono text-xs text-ink-3">{k.day} · {k.focus_minutes} min focus{k.mood ? ` · mood ${k.mood}/5` : ""}</p>
                  {k.plan && <p><span className="text-ink-2">Plan:</span> {k.plan}</p>}
                  {k.done && <p><span className="text-ink-2">Done:</span> {k.done}</p>}
                  {k.blockers && <p><span className="text-ink-2">Blockers:</span> {k.blockers}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
