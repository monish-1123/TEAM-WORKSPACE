import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { requireWs } from "@/lib/workspaces";
import { TableGrid, TableTitle, type Col, type Row } from "./table-grid";

export const metadata = { title: "Table" };

export default async function TablePage({ params }: PageProps<"/w/[slug]/t/[id]">) {
  const { slug, id } = await params;
  const { workspace } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [tableRes, cols, rows, canEdit] = await Promise.all([
    supabase.from("db_tables").select("id, name, icon, workspace_id, space_id, kind, deleted_at").eq("id", id).maybeSingle(),
    supabase.from("db_columns").select("id, name, type, config, is_builtin").eq("table_id", id).order("position"),
    supabase.from("db_rows").select("id, values, row_number").eq("table_id", id).is("deleted_at", null).order("position").limit(2000),
    supabase.rpc("can_edit_table", { t: id }),
  ]);
  const table = tableRes.data;
  if (!table || table.workspace_id !== workspace.id || table.deleted_at) notFound();
  return (
    <div className="space-y-4">
      <PageHeader crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Tables" }]} title={
        <span className="flex items-center gap-2">
          <span aria-hidden>{table.icon || "▦"}</span>
          {canEdit.data === true && table.kind === "custom" ? <TableTitle slug={slug} tableId={id} name={table.name as string} /> : (table.name as string)}
        </span>
      } />
      <TableGrid slug={slug} tableId={id} name={table.name as string} canEdit={canEdit.data === true} canDelete={table.kind === "custom"} columns={(cols.data ?? []) as Col[]} rows={(rows.data ?? []) as Row[]} />
    </div>
  );
}
