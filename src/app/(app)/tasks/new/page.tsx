import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createTask } from "../actions";
import { TaskForm } from "../task-form";

export const metadata = { title: "New task · Team Workspace" };

export default async function NewTaskPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name").order("full_name");
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-medium tracking-tight">New task</h1>
      <TaskForm action={createTask} people={data ?? []} />
    </div>
  );
}
