import { notFound } from "next/navigation";
import { requireWs } from "@/lib/workspaces";
import { editableSpaces } from "@/lib/spaces";
import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/types";
import { updateTask } from "../../actions";
import { TaskForm } from "../../task-form";
import { DangerZone } from "./danger-zone";

export const metadata = { title: "Edit task" };

export default async function EditTaskPage({ params }: PageProps<"/w/[slug]/tasks/[id]/edit">) {
  const { id, slug } = await params;
  const { user, workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [t, people, a, spaces] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("workspace_members").select("user_id, profiles(full_name)").eq("workspace_id", workspace.id),
    supabase.from("task_assignees").select("user_id").eq("task_id", id),
    editableSpaces(workspace, role, user.id),
  ]);
  const task = t.data as Task | null;
  if (!task || task.workspace_id !== workspace.id) notFound();
  return (
    <div className="space-y-8">
      <h1 className="page-title">Edit task</h1>
      {/* the router keeps this page; without the key a second visit still shows the values from before the last save */}
      <TaskForm key={task.updated_at} action={updateTask} task={task} slug={slug} spaces={spaces} onlyMe={workspace.kind === "personal" ? user.id : undefined} people={(people.data ?? []).map((m) => ({ id: m.user_id as string, full_name: ((m.profiles as unknown as { full_name: string } | null)?.full_name) || "Member" }))} assigned={(a.data ?? []).map((r) => r.user_id)} />
      <DangerZone slug={slug} id={task.id} archived={task.archived} />
    </div>
  );
}
