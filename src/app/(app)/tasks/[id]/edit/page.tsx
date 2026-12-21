import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/types";
import { updateTask } from "../../actions";
import { TaskForm } from "../../task-form";
import { DangerZone } from "./danger-zone";

export const metadata = { title: "Edit task · Team Workspace" };

export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]/edit">) {
  const { id } = await params;
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [t, people, a] = await Promise.all([
    supabase.from("tasks").select("*").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, full_name").order("full_name"),
    supabase.from("task_assignees").select("user_id").eq("task_id", id),
  ]);
  const task = t.data as Task | null;
  if (!task) notFound();
  return (
    <div className="space-y-8">
      <h1 className="text-xl font-medium tracking-tight">Edit task</h1>
      <TaskForm action={updateTask} task={task} people={people.data ?? []} assigned={(a.data ?? []).map((r) => r.user_id)} />
      <DangerZone id={task.id} archived={task.archived} />
    </div>
  );
}
