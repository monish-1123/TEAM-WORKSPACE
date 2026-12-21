import { notFound } from "next/navigation";
import { requireWs } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/types";
import { updateTask } from "../../actions";
import { TaskForm } from "../../task-form";
import { DangerZone } from "./danger-zone";

export const metadata = { title: "Edit task · Team Workspace" };

export default async function EditTaskPage({ params }: PageProps<"/w/[slug]/tasks/[id]/edit">) {
  const { id, slug } = await params;
  const { workspace } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [t, people, a] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("workspace_members").select("user_id, profiles(full_name)").eq("workspace_id", workspace.id),
    supabase.from("task_assignees").select("user_id").eq("task_id", id),
  ]);
  const task = t.data as Task | null;
  if (!task || task.workspace_id !== workspace.id) notFound();
  return (
    <div className="space-y-8">
      <h1 className="text-xl font-medium tracking-tight">Edit task</h1>
      <TaskForm action={updateTask} task={task} slug={slug} people={(people.data ?? []).map((m) => ({ id: m.user_id as string, full_name: ((m.profiles as unknown as { full_name: string } | null)?.full_name) || "Member" }))} assigned={(a.data ?? []).map((r) => r.user_id)} />
      <DangerZone slug={slug} id={task.id} archived={task.archived} />
    </div>
  );
}
