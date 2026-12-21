import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Workspace, WorkspaceRole } from "@/lib/types";

export const ROLE_RANK: Record<WorkspaceRole, number> = { viewer: 0, member: 1, admin: 2, owner: 3 };

export const hasRole = (role: WorkspaceRole | null | undefined, min: WorkspaceRole) =>
  !!role && ROLE_RANK[role] >= ROLE_RANK[min];

/** Workspaces the signed-in user belongs to, with their role. RLS limits this to their own memberships. */
export const getMyWorkspaces = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workspace_members")
    .select("role, workspaces(*)")
    .eq("user_id", userId);
  return (data ?? [])
    .map((r) => ({ role: r.role as WorkspaceRole, workspace: r.workspaces as unknown as Workspace }))
    .filter((r) => r.workspace && !r.workspace.archived_at);
});

/** One workspace by slug plus the caller's role. 404 if they are not a member. */
export const getWorkspace = cache(async (slug: string, userId: string) => {
  const found = (await getMyWorkspaces(userId)).find((w) => w.workspace.slug === slug);
  if (!found) notFound();
  return found;
});
