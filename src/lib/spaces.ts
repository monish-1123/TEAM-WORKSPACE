import { createClient } from "@/lib/supabase/server";
import type { Workspace, WorkspaceRole } from "@/lib/types";
import { hasRole } from "@/lib/workspaces-client";

/** The same rule as space_role() in the database: admins, else your role in the space, else anyone if it is open. */
export const canEditSpace = (role: WorkspaceRole, access: string, mine?: string) =>
  hasRole(role, "admin") || (role !== "viewer" && ["owner", "editor"].includes(mine ?? (access === "open" ? "editor" : "viewer")));

/** The spaces of a workspace someone may add to, named with their parents ("Club › Events"). */
export async function editableSpaces(workspace: Workspace, role: WorkspaceRole, userId: string) {
  if (workspace.kind === "personal") return [];
  const supabase = await createClient();
  const [{ data: spaces }, { data: mine }] = await Promise.all([
    supabase.from("spaces").select("id, name, parent_space_id, access").eq("workspace_id", workspace.id).is("deleted_at", null).is("archived_at", null),
    supabase.from("space_members").select("space_id, role").eq("user_id", userId),
  ]);
  const byId = new Map((spaces ?? []).map((s) => [s.id as string, s]));
  const roles = new Map((mine ?? []).map((m) => [m.space_id as string, m.role as string]));
  const name = (id: string | null): string => { const s = id ? byId.get(id) : null; return s ? `${s.parent_space_id && byId.has(s.parent_space_id as string) ? `${name(s.parent_space_id as string)} › ` : ""}${s.name}` : ""; };
  return (spaces ?? []).filter((s) => canEditSpace(role, s.access as string, roles.get(s.id as string)))
    .map((s) => ({ id: s.id as string, name: name(s.id as string) })).sort((a, b) => a.name.localeCompare(b.name));
}
