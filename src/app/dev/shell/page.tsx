import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { HomeView } from "@/components/home/home-view";
import type { HomeTask } from "@/components/home/home-tasks";

// Renders the real frame and home page with made-up data so they can be checked without signing in. Development only.
export default function DevShell() {
  if (process.env.NODE_ENV === "production") notFound();
  const task = (id: number, title: string, workspace: string, space: string | null, priority: HomeTask["priority"], due: string, urgent = false): HomeTask =>
    ({ id: String(id), userId: "u", title, slug: workspace === "Sample Team" ? "team" : "demo", workspace, icon: "", color: "#0f766e", space, priority, status: "todo", progress: 0, note: "", due, urgent, date: null, days: due === "Today" ? 0 : due === "Tomorrow" ? 1 : null });
  const tasks = [
    task(1, "Write the field notes", "Sample School", "Science", "urgent", "Today", true),
    task(2, "Read the second section", "Sample School", "History", "high", "Today", true),
    task(3, "Plan the next meeting", "Sample Team", "Planning", "medium", "Today"),
    task(4, "Draft questions", "Sample School", null, "low", "Tomorrow"),
    task(5, "Tidy the prototype", "Sample Team", "Website", "urgent", "Urgent priority", true),
  ];
  return (
    <AppShell userId="" name="Sample Person" email="sample@example.com" avatarUrl={null} isAdmin
      workspaces={[
        { id: "1", slug: "demo", name: "Sample School", icon: "", color: "#0f766e", role: "owner", canCreateTasks: true },
        { id: "2", slug: "team", name: "Sample Team", icon: "", color: "#0f766e", role: "member" },
      ]}
      spaces={[
        { id: "a", slug: "demo", parentId: null, name: "Subjects", icon: "📁", color: "#64748b", access: "private" },
        { id: "b", slug: "demo", parentId: "a", name: "Science", icon: "🌿", color: "#64748b", access: "open" },
        { id: "c", slug: "demo", parentId: "a", name: "History", icon: "📖", color: "#64748b", access: "open" },
      ]}
      members={["Ana", "Ben", "Cam", "Dee", "Eli", "Fay"].map((n, i) => ({ slug: "demo", id: n, name: n, url: null, role: i ? "member" : "owner" }))}>
      <HomeView date="Tuesday 23 April" tasks={tasks} week={{ done: 3, active: 2, upcoming: 4 }} />
    </AppShell>
  );
}
