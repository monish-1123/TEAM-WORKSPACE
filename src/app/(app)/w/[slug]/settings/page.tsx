import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace, hasRole } from "@/lib/workspaces";
import { SettingsForm } from "./settings-form";
import { DangerPanel } from "./danger-panel";
import { MembersPanel, type InviteRow, type MemberRow } from "./members-panel";

export const metadata = { title: "Workspace settings" };

export default async function WorkspaceSettings({ params }: PageProps<"/w/[slug]/settings">) {
  const { slug } = await params;
  const { user } = await requireUser();
  const { workspace: w, role } = await getWorkspace(slug, user.id);
  if (!hasRole(role, "admin") || w.kind === "personal") notFound();
  const supabase = await createClient();
  const [m, inv] = await Promise.all([
    supabase.from("workspace_members").select("user_id, role, profiles(full_name, email, avatar_url)").eq("workspace_id", w.id).order("joined_at"),
    supabase.from("workspace_invites").select("id, code, role, expires_at, uses").eq("workspace_id", w.id).is("revoked_at", null).order("created_at", { ascending: false }),
  ]);
  const members: MemberRow[] = (m.data ?? []).map((r) => {
    const p = r.profiles as unknown as { full_name: string; email: string | null; avatar_url: string | null } | null;
    return { userId: r.user_id as string, name: p?.full_name || p?.email || "Member", email: p?.email ?? null, avatar: p?.avatar_url ?? null, role: r.role as string };
  });
  const invites: InviteRow[] = (inv.data ?? []).map((i) => ({ id: i.id as string, code: i.code as string, role: i.role as string, expiresAt: i.expires_at as string | null, uses: i.uses as number }));
  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <PageHeader crumbs={[{ label: w.name, href: `/w/${w.slug}` }, { label: "Settings" }]} title="Workspace settings" />
      <SettingsForm
        slug={w.slug} name={w.name} description={w.description} isOwner={role === "owner"}
        membersCanCreateTasks={w.members_can_create_tasks} viewersCanComment={w.viewers_can_comment} membersCanCreateSpaces={w.members_can_create_spaces}
      />
      <MembersPanel slug={w.slug} me={user.id} members={members} invites={invites} canManage />
      {role === "owner" && <DangerPanel slug={w.slug} name={w.name} canDelete={!w.is_home} others={members.filter((x) => x.userId !== user.id).map((x) => ({ id: x.userId, name: x.name }))} />}
    </div>
  );
}
