import { cache } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasRole, PERSONAL } from "@/lib/workspaces-client";
import type { Workspace, WorkspaceRole } from "@/lib/types";

export { hasRole, PERSONAL, ROLE_RANK } from "@/lib/workspaces-client";

/** Workspaces the signed-in user belongs to, with their role. RLS limits this to their own memberships.
    The database makes one personal workspace per person, named after them; the app calls it /w/me, "Personal space". */
export const getMyWorkspaces = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workspace_members")
    .select("role, workspaces(*)")
    .eq("user_id", userId);
  return (data ?? [])
    .map((r) => ({ role: r.role as WorkspaceRole, workspace: r.workspaces as unknown as Workspace }))
    .filter((r) => r.workspace && !r.workspace.archived_at)
    .map((r) => (r.workspace.kind === "personal" ? { ...r, workspace: { ...r.workspace, slug: PERSONAL, name: "Personal space" } } : r));
});

/** One workspace by slug plus the caller's role. 404 if they are not a member. */
export const getWorkspace = cache(async (slug: string, userId: string) => {
  const found = (await getMyWorkspaces(userId)).find((w) => w.workspace.slug === slug);
  if (!found) notFound();
  return found;
});

/** For server actions and pages: signed-in user + their membership of the workspace named by `slug` (404 if none). */
export async function requireWs(slug: string) {
  const { user, profile } = await requireUser();
  const { workspace, role } = await getWorkspace(slug, user.id);
  return { user, profile, workspace, role };
}

/** Owners and admins always may; plain members only when the owner switched it on. */
export const canCreateTasks = (w: Pick<Workspace, "members_can_create_tasks">, role: WorkspaceRole | null | undefined) =>
  hasRole(role, "admin") || (role === "member" && w.members_can_create_tasks);
export const canCreateSpaces = (w: Pick<Workspace, "members_can_create_spaces">, role: WorkspaceRole | null | undefined) =>
  hasRole(role, "admin") || (role === "member" && w.members_can_create_spaces);
