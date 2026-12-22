import { EmptyState } from "@/components/empty-state";
import { TaskList } from "@/components/home/home-tasks";
import { card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getHome } from "@/lib/home";

export const metadata = { title: "Upcoming · Team Workspace" };

export default async function UpcomingPage() {
  const { user, profile } = await requireUser();
  const { open } = await getHome(user.id, profile.timezone);
  return (
    <div className="space-y-6">
      <h1 className="page-title">Upcoming</h1>
      {open.length === 0 ? <EmptyState title="Nothing coming up" hint="Open tasks assigned to you show here, soonest first." /> : (
        <section className={`${card} p-5`}><TaskList tasks={open} /></section>
      )}
    </div>
  );
}
