import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import { canCreateTasks, getMyWorkspaces } from "@/lib/workspaces";
import Loading from "./loading";

async function Shell({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireUser();
  const mine = (await getMyWorkspaces(user.id)).filter((m) => m.workspace.kind === "team");
  const workspaces = mine.map(({ workspace: w, role }) => ({ slug: w.slug, name: w.name, icon: w.icon, color: w.color, isHome: w.is_home, role, canCreateTasks: canCreateTasks(w, role) }));
  return (
    <AppShell name={profile.full_name || profile.email || "You"} email={profile.email} avatarUrl={profile.avatar_url} isAdmin={profile.role === "admin"} workspaces={workspaces}>
      {children}
    </AppShell>
  );
}

// Auth reads cookies (runtime data), so it must sit inside Suspense with cacheComponents on.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<Loading />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
