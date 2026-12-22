import { HomeView } from "@/components/home/home-view";
import { getHome } from "@/lib/home";
import { canCreateTasks, requireWs } from "@/lib/workspaces";

export const metadata = { title: "Home · Team Workspace" };

export default async function DashboardPage({ params }: PageProps<"/w/[slug]/dashboard">) {
  const { slug } = await params;
  const { user, profile, workspace, role } = await requireWs(slug);
  const home = await getHome(user.id, profile.timezone);
  return <HomeView {...home} name={(profile.full_name || "there").split(" ")[0]} viewAll="/upcoming" createHref={canCreateTasks(workspace, role) ? `/w/${slug}/tasks/new` : null} />;
}
