import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { hasRole, requireWs } from "@/lib/workspaces";
import { NewSpaceForm } from "./new-space-form";

export const metadata = { title: "New space" };

export default async function NewSpacePage({ params, searchParams }: PageProps<"/w/[slug]/spaces/new">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace, role } = await requireWs(slug);
  const parent = typeof sp.parent === "string" && /^[0-9a-f-]{36}$/i.test(sp.parent) ? sp.parent : "";
  const { data: inside } = parent ? await (await createClient()).from("spaces").select("name, access").eq("id", parent).eq("workspace_id", workspace.id).is("deleted_at", null).maybeSingle() : { data: null };
  if (parent && !inside) notFound();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Spaces" }]} title={inside ? `New sub-space in ${inside.name}` : "New space"} description="A space is a section of the workspace, like a channel. Put pages and tables in it." />
      <NewSpaceForm key={parent} slug={slug} parent={parent} parentAccess={inside?.access ?? "open"} isAdmin={hasRole(role, "admin")} />
    </div>
  );
}
