import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { redirect } from "next/navigation";
import { getAuthUser, getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canCreateSpaces, canCreateTasks, getMyWorkspaces, hasRole } from "@/lib/workspaces";
import Loading from "./loading";

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  // profile, memberships and spaces are independent: fetch together
  const [cur, all, { data: sp }, { data: wm }, { data: sm }] = await Promise.all([
    getCurrentUser(),
    getMyWorkspaces(user.id),
    supabase.from("spaces").select("id, workspace_id, parent_space_id, name, icon, access, position").is("deleted_at", null).is("archived_at", null).order("position").order("name"),
    supabase.from("workspace_members").select("workspace_id, role, profiles(id, full_name, avatar_url)"),
    supabase.from("space_members").select("space_id, role").eq("user_id", user.id),
  ]);
  if (!cur) redirect("/login");
  const { profile } = cur;
  const mine = all.filter((m) => m.workspace.kind === "team");
  const workspaces = mine.map(({ workspace: w, role }) => ({ id: w.id, slug: w.slug, name: w.name, icon: w.icon, color: w.color, role, canCreateTasks: canCreateTasks(w, role), canCreateSpaces: canCreateSpaces(w, role) }));
  const byId = new Map(mine.map((m) => [m.workspace.id, m]));
  const spaceRole = new Map((sm ?? []).map((m) => [m.space_id as string, m.role as string]));
  // the same rule as space_role() in the database: admins, else your role in the space, else anyone if it is open
  const canAdd = (s: { id: unknown; workspace_id: unknown; access: unknown }) => {
    const { workspace: w, role } = byId.get(s.workspace_id as string)!;
    return canCreateSpaces(w, role) && (hasRole(role, "admin") || ["owner", "editor"].includes(spaceRole.get(s.id as string) ?? (s.access === "open" ? "editor" : "viewer")));
  };
  const spaces = (sp ?? []).filter((s) => byId.has(s.workspace_id as string)).map((s) => ({ id: s.id as string, slug: byId.get(s.workspace_id as string)!.workspace.slug, parentId: s.parent_space_id as string | null, name: s.name as string, icon: s.icon as string, access: s.access as string, canAdd: canAdd(s) }));
  const members = (wm ?? []).flatMap((r) => {
    const p = r.profiles as unknown as { id: string; full_name: string; avatar_url: string | null } | null;
    const ws = byId.get(r.workspace_id as string)?.workspace.slug;
    return p && ws ? [{ slug: ws, id: p.id, name: p.full_name || "Member", url: p.avatar_url, role: r.role as string }] : [];
  }).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <AppShell userId={user.id} name={profile.full_name || profile.email || "You"} email={profile.email} avatarUrl={profile.avatar_url} isAdmin={profile.role === "admin"} workspaces={workspaces} spaces={spaces} members={members}>
      {children}
    </AppShell>
  );
}

// Auth reads cookies (runtime data), so it must sit inside Suspense with cacheComponents on.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<Loading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
