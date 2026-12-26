"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { requireWs } from "@/lib/workspaces";

const slugField = z.string().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/);
const uuid = z.uuid();
const COLUMN_TYPES = ["text", "number", "select", "date", "checkbox", "url"] as const;

export async function createTable(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const p = z.object({
    slug: slugField, name: z.string().trim().min(1, "Name is required").max(120), space: z.union([z.literal(""), uuid]),
  }).safeParse({ slug: form.get("slug"), name: form.get("name"), space: String(form.get("space") ?? "") });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { user, workspace, role } = await requireWs(p.data.slug);
  if (role === "viewer") return { ok: false, error: "Viewers cannot create tables" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_tables").insert({
    workspace_id: workspace.id, space_id: p.data.space || null, name: p.data.name, created_by: user.id,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  const { error: e } = await supabase.from("db_columns").insert({ table_id: data.id, name: "Name", type: "title", position: 0 });
  if (e) { await supabase.from("db_tables").delete().eq("id", data.id); return { ok: false, error: e.message }; } // or trying again would create it twice
  revalidatePath("/", "layout");
  redirect(`/w/${p.data.slug}/t/${data.id}`);
}

const ok = (r: { error: { message: string; code?: string } | null }): ActionResult =>
  r.error ? { ok: false, error: r.error.code === "23505" ? "Another column already has that name" : r.error.message } : { ok: true };

export async function addColumn(slug: string, tableId: string, name: string, type: string, options: string[]): Promise<ActionResult> {
  const p = z.object({ slug: slugField, tableId: uuid, name: z.string().trim().min(1, "Name is required").max(80), type: z.enum(COLUMN_TYPES), options: z.array(z.string().trim().min(1).max(40)).max(30) }).safeParse({ slug, tableId, name, type, options });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  await requireWs(p.data.slug);
  const supabase = await createClient();
  const { data: last } = await supabase.from("db_columns").select("position").eq("table_id", tableId).order("position", { ascending: false }).limit(1);
  const r = await supabase.from("db_columns").insert({ table_id: tableId, name: p.data.name, type: p.data.type, config: p.data.type === "select" ? { options: p.data.options } : {}, position: ((last?.[0]?.position as number | undefined) ?? 0) + 1 });
  revalidatePath("/", "layout");
  return ok(r);
}

export async function renameColumn(slug: string, columnId: string, name: string): Promise<ActionResult> {
  const p = z.object({ slug: slugField, columnId: uuid, name: z.string().trim().min(1, "Name is required").max(80, "Keep the name under 80 characters") }).safeParse({ slug, columnId, name });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  await requireWs(p.data.slug);
  const supabase = await createClient();
  const r = await supabase.from("db_columns").update({ name: p.data.name }).eq("id", columnId).select("id");
  if (!r.error && !r.data.length) return { ok: false, error: "You can't rename this column" };
  revalidatePath("/", "layout");
  return ok(r);
}

export async function renameTable(slug: string, tableId: string, name: string): Promise<ActionResult> {
  const p = z.object({ slug: slugField, tableId: uuid, name: z.string().trim().min(1, "Name is required").max(120, "Keep the name under 120 characters") }).safeParse({ slug, tableId, name });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  await requireWs(p.data.slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_tables").update({ name: p.data.name }).eq("id", tableId).eq("kind", "custom").select("id");
  if (error) return { ok: false, error: error.message };
  if (!data.length) return { ok: false, error: "You can't rename this table" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteColumn(slug: string, columnId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !uuid.safeParse(columnId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_columns").delete().eq("id", columnId).eq("is_builtin", false).neq("type", "title").select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "This column cannot be deleted" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addRow(slug: string, tableId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !uuid.safeParse(tableId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data: last } = await supabase.from("db_rows").select("position").eq("table_id", tableId).order("position", { ascending: false }).limit(1);
  const r = await supabase.from("db_rows").insert({ table_id: tableId, position: ((last?.[0]?.position as number | undefined) ?? 0) + 1 });
  revalidatePath("/", "layout");
  return ok(r);
}

export async function setCell(slug: string, rowId: string, columnId: string, value: string | number | boolean | null): Promise<ActionResult> {
  const p = z.object({ slug: slugField, rowId: uuid, columnId: uuid, value: z.union([z.string().max(5000), z.number(), z.boolean(), z.null()]) }).safeParse({ slug, rowId, columnId, value });
  if (!p.success) return { ok: false, error: "Bad value" };
  await requireWs(p.data.slug);
  const supabase = await createClient();
  const { data: row, error } = await supabase.from("db_rows").select("values").eq("id", rowId).is("deleted_at", null).maybeSingle();
  if (error || !row) return { ok: false, error: error?.message ?? "Row not found" };
  const next = { ...(row.values as Record<string, unknown>), [columnId]: p.data.value };
  const { data, error: e } = await supabase.from("db_rows").update({ values: next }).eq("id", rowId).select("id");
  if (e) return { ok: false, error: e.message };
  if (!data?.length) return { ok: false, error: "You can't edit this table" };
  return { ok: true };
}

export async function deleteRow(slug: string, rowId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !uuid.safeParse(rowId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_rows").update({ deleted_at: new Date().toISOString() }).eq("id", rowId).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You can't edit this table" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function restoreRow(slug: string, rowId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !uuid.safeParse(rowId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_rows").update({ deleted_at: null }).eq("id", rowId).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You can't edit this table" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTable(slug: string, tableId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !uuid.safeParse(tableId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("db_tables").update({ deleted_at: new Date().toISOString() }).eq("id", tableId).eq("kind", "custom").select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You can't delete this table" };
  revalidatePath("/", "layout");
  redirect(`/w/${slug}`);
}
