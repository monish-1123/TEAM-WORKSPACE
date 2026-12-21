import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getWorkspace, hasRole } from "@/lib/workspaces";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Workspace settings · Team Workspace" };

export default async function WorkspaceSettings({ params }: PageProps<"/w/[slug]/settings">) {
  const { slug } = await params;
  const { user } = await requireUser();
  const { workspace: w, role } = await getWorkspace(slug, user.id);
  if (!hasRole(role, "admin")) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader crumbs={[{ label: w.name, href: `/w/${w.slug}` }, { label: "Settings" }]} title="Workspace settings" />
      <SettingsForm
        slug={w.slug} name={w.name} description={w.description} isOwner={role === "owner"}
        membersCanCreateTasks={w.members_can_create_tasks} viewersCanComment={w.viewers_can_comment} membersCanCreateSpaces={w.members_can_create_spaces}
      />
    </div>
  );
}
