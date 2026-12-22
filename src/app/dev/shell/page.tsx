import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { NewWorkspaceForm } from "@/app/(app)/workspaces/new/new-workspace-form";

// Renders the real signed-in shell with sample data so it can be checked without logging in. Development only.
export default function DevShell() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AppShell name="Aditi Rao" email="aditi@example.com" avatarUrl={null} isAdmin workspaces={[
      { slug: "home", name: "Team Workspace", icon: "", color: "#0f766e", isHome: true, role: "owner" },
      { slug: "study-group", name: "Study Group", icon: "📚", color: "#4f46e5", isHome: false, role: "member" },
      { slug: "hack-night", name: "Hack Night", icon: "🚀", color: "#be123c", isHome: false, role: "admin" },
    ]}>
      <PageHeader crumbs={[{ label: "Home workspace", href: "#" }, { label: "Tasks" }]} title="Tasks" count={12} actions={<Button size="sm">New task</Button>} />
      <EmptyState title="No tasks yet" hint="Tasks you create or get assigned show up here." action={<Button size="sm">Create task</Button>} />
      <div className="mx-auto mt-8 max-w-xl border-t border-border pt-8"><NewWorkspaceForm /></div>
    </AppShell>
  );
}
