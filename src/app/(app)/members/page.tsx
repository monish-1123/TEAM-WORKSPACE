import { EmptyState } from "@/components/empty-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { MembersGrid } from "./members-grid";

export const metadata = { title: "Members · Team Workspace" };

export default async function MembersPage() {
  await requireUser();
  const supabase = await createClient();
  const [{ data: profiles, error }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name"),
    supabase.from("task_assignees").select("user_id, status, tasks!inner(archived)").neq("status", "done").eq("tasks.archived", false),
  ]);
  if (error) return <EmptyState title="Couldn't load members" hint={error.message} />;
  const active = new Map<string, number>();
  for (const r of rows ?? []) active.set(r.user_id, (active.get(r.user_id) ?? 0) + 1);
  const members = (profiles as Profile[]).map((p) => ({
    id: p.id, full_name: p.full_name || p.email || "Unnamed", avatar_url: p.avatar_url,
    club_position: p.club_position, role: p.role, joined_on: p.joined_on, active: active.get(p.id) ?? 0,
  }));
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-medium tracking-tight">Members</h1>
      <MembersGrid members={members} />
    </div>
  );
}
