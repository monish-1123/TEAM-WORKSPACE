import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { editableSpaces } from "@/lib/spaces";
import { createClient } from "@/lib/supabase/server";
import { canCreateTasks, requireWs } from "@/lib/workspaces";
import { createTask } from "../actions";
import { TaskForm } from "../task-form";

export const metadata = { title: "New task" };

export default async function NewTaskPage({ params, searchParams }: PageProps<"/w/[slug]/tasks/new">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { user, workspace, role } = await requireWs(slug);
  if (!canCreateTasks(workspace, role)) notFound();
  const supabase = await createClient();
  const [{ data }, spaces] = await Promise.all([
    supabase.from("workspace_members").select("user_id, profiles(full_name)").eq("workspace_id", workspace.id),
    editableSpaces(workspace, role, user.id),
  ]);
  const people = (data ?? []).map((m) => ({ id: m.user_id as string, full_name: ((m.profiles as unknown as { full_name: string } | null)?.full_name) || "Member" })).sort((a, b) => a.full_name.localeCompare(b.full_name));
  return (
    <div className="space-y-6">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Tasks", href: `/w/${slug}/tasks` }]} title="New task" />
      <TaskForm action={createTask} slug={slug} people={people} assigned={[user.id]} onlyMe={workspace.kind === "personal" ? user.id : undefined} spaces={spaces} space={spaces.find((s) => s.id === sp.space)?.id} />
    </div>
  );
}
