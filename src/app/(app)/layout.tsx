import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";
import Loading from "./loading";

async function Shell({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  return (
    <AppShell name={profile.full_name || profile.email || "You"} email={profile.email} avatarUrl={profile.avatar_url} isAdmin={profile.role === "admin"}>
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
