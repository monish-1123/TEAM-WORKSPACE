import { PageHeader } from "@/components/page-header";
import { hasRole, requireWs } from "@/lib/workspaces";
import { NewSpaceForm } from "./new-space-form";

export const metadata = { title: "New space · Team Workspace" };

export default async function NewSpacePage({ params, searchParams }: PageProps<"/w/[slug]/spaces/new">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace, role } = await requireWs(slug);
  const parent = typeof sp.parent === "string" && /^[0-9a-f-]{36}$/i.test(sp.parent) ? sp.parent : "";
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Spaces" }]} title={parent ? "New sub-space" : "New space"} description="A space is a section of the workspace, like a channel. Put pages and tables in it." />
      <NewSpaceForm slug={slug} parent={parent} isAdmin={hasRole(role, "admin")} />
    </div>
  );
}
