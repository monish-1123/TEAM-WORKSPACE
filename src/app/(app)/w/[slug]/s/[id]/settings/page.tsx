import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import type { Space } from "@/lib/types";
import { hasRole, requireWs } from "@/lib/workspaces";
import { SpaceSettings } from "./space-settings";

export const metadata = { title: "Space settings · Team Workspace" };

export default async function SpaceSettingsPage({ params }: PageProps<"/w/[slug]/s/[id]/settings">) {
  const { slug, id } = await params;
  const { workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("spaces").select("*").eq("id", id).maybeSingle();
  const space = data as Space | null;
  if (!space || space.workspace_id !== workspace.id || space.deleted_at) notFound();
  const { data: mine } = await supabase.rpc("space_role", { sp: id });
  if (mine !== "owner") notFound();
  const [mem, ws] = await Promise.all([
    supabase.from("space_members").select("user_id, role").eq("space_id", id),
    supabase.from("workspace_members").select("profiles(id, full_name)").eq("workspace_id", workspace.id),
  ]);
  const people = (ws.data ?? []).map((r) => r.profiles as unknown as { id: string; full_name: string } | null).filter((p): p is { id: string; full_name: string } => !!p);
  const name = new Map(people.map((p) => [p.id, p.full_name]));
  const members = (mem.data ?? []).map((m) => ({ userId: m.user_id as string, role: m.role as string, name: name.get(m.user_id as string) ?? "Member" }));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: space.name, href: `/w/${slug}/s/${id}` }]} title="Space settings" />
      <SpaceSettings slug={slug} space={space} members={members} people={people} isAdmin={hasRole(role, "admin")} />
    </div>
  );
}
