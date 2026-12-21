import { EmptyState } from "@/components/empty-state";
import { requireWs } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { MembersGrid } from "./members-grid";

export const metadata = { title: "Members · Team Workspace" };

export default async function MembersPage({ params }: PageProps<"/w/[slug]/members">) {
  const { slug } = await params;
  const { workspace } = await requireWs(slug);
  const supabase = await createClient();
  const [{ data: profiles, error }, { data: rows }] = await Promise.all([
    supabase.from("workspace_members").select("role, profiles(*)").eq("workspace_id", workspace.id),
    supabase.from("task_assignees").select("user_id, status, tasks!inner(archived, workspace_id)").neq("status", "done").eq("tasks.archived", false).eq("tasks.workspace_id", workspace.id),
  ]);
  if (error) return <EmptyState title="Couldn't load members" hint={error.message} />;
  const active = new Map<string, number>();
  for (const r of rows ?? []) active.set(r.user_id, (active.get(r.user_id) ?? 0) + 1);
  const members = (profiles ?? []).map((r) => ({ role: r.role as string, p: r.profiles as unknown as Profile | null })).filter((r): r is { role: string; p: Profile } => !!r.p)
    .map(({ role, p }) => ({
      id: p.id, full_name: p.full_name || p.email || "Unnamed", avatar_url: p.avatar_url,
      club_position: p.club_position, role: (role === "owner" ? "admin" : role) as "admin" | "member" | "viewer", joined_on: p.joined_on, active: active.get(p.id) ?? 0,
    })).sort((a, b) => a.full_name.localeCompare(b.full_name));
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-medium tracking-tight">Members</h1>
      <MembersGrid slug={slug} members={members} />
    </div>
  );
}
