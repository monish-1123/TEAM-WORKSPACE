import { PageHeader } from "@/components/page-header";
import { requireWs } from "@/lib/workspaces";
import { NewTableForm } from "./new-table-form";

export const metadata = { title: "New table · Team Workspace" };

export default async function NewTablePage({ params, searchParams }: PageProps<"/w/[slug]/t/new">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace } = await requireWs(slug);
  const space = typeof sp.space === "string" && /^[0-9a-f-]{36}$/i.test(sp.space) ? sp.space : "";
  return (
    <div className="mx-auto max-w-md">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Tables" }]} title="New table" description="Rows and columns for anything: a sign-up list, an inventory, a budget." />
      <NewTableForm slug={slug} space={space} />
    </div>
  );
}
