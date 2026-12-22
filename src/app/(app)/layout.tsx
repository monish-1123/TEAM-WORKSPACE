import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { redirect } from "next/navigation";
import { getAuthUser, getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canCreateTasks, getMyWorkspaces } from "@/lib/workspaces";
import Loading from "./loading";

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  // profile, memberships and spaces are independent: fetch together
  const [cur, all, { data: sp }, { data: wm }] = await Promise.all([
    getCurrentUser(),
    getMyWorkspaces(user.id),
    supabase.from("spaces").select("id, workspace_id, parent_space_id, name, icon, access, position").is("deleted_at", null).is("archived_at", null).order("position").order("name"),
    supabase.from("workspace_members").select("workspace_id, profiles(id, full_name, avatar_url)"),
  ]);
  if (!cur) redirect("/login");
  const { profile } = cur;
  const mine = all.filter((m) => m.workspace.kind === "team");
  const workspaces = mine.map(({ workspace: w, role }) => ({ slug: w.slug, name: w.name, icon: w.icon, color: w.color, isHome: w.is_home, role, canCreateTasks: canCreateTasks(w, role) }));
  const slugOf = new Map(mine.map((m) => [m.workspace.id, m.workspace.slug]));
  const spaces = (sp ?? []).filter((s) => slugOf.has(s.workspace_id as string)).map((s) => ({ id: s.id as string, slug: slugOf.get(s.workspace_id as string)!, parentId: s.parent_space_id as string | null, name: s.name as string, icon: s.icon as string, access: s.access as string }));
  const members = (wm ?? []).flatMap((r) => {
    const p = r.profiles as unknown as { id: string; full_name: string; avatar_url: string | null } | null;
    const ws = slugOf.get(r.workspace_id as string);
    return p && ws ? [{ slug: ws, id: p.id, name: p.full_name || "Member", url: p.avatar_url }] : [];
  });
  return (
    <AppShell name={profile.full_name || profile.email || "You"} email={profile.email} avatarUrl={profile.avatar_url} isAdmin={profile.role === "admin"} workspaces={workspaces} spaces={spaces} members={members}>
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
