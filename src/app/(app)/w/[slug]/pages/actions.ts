"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { MAX_PAGE_BYTES, TOO_LONG } from "@/lib/page-doc";
import { pack } from "@/lib/page-store";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { requireWs } from "@/lib/workspaces";

const slugField = z.string().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/);

const first = (e: z.ZodError) => e.issues[0]?.message ?? "Invalid input";
const id = z.uuid();

export async function createPage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  const { user, workspace, role } = await requireWs(slug.data);
  const space = z.union([z.literal(""), z.uuid()]).safeParse(form.get("space") ?? "");
  if (!space.success) return { ok: false, error: "Bad space" };
  if (role === "viewer") return { ok: false, error: "Viewers cannot create pages" };
  const title = z.string().trim().max(200).safeParse(form.get("title") ?? "");
  if (!title.success) return { ok: false, error: first(title.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").insert({ title: title.data || "Untitled", owner_id: user.id, workspace_id: workspace.id, ...(space.data ? { space_id: space.data, visibility: "space" } : {}) }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect(`/w/${workspace.slug}/pages/${data.id}?edit=1`);
}

const saveSchema = z.object({ id, title: z.string().trim().min(1, "Title is required").max(200), doc: z.string().max(MAX_PAGE_BYTES, TOO_LONG), version: z.string().max(40), force: z.string().optional() });

/** `version` is the page's updated_at when this text was opened; a page someone else saved since then is only replaced with `force`. */
export async function savePage(_: ActionResult | null, form: FormData): Promise<ActionResult & { version?: string; conflict?: boolean }> {
  await requireUser();
  const p = saveSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: first(p.error) };
  let page: ReturnType<typeof pack>;
  try { page = pack(JSON.parse(p.data.doc)); } catch { return { ok: false, error: "This page holds something that can't be saved. Undo the last thing you pasted and try again." }; }
  if (page.content.length > 200000) return { ok: false, error: TOO_LONG };
  const supabase = await createClient();
  const update = supabase.from("pages").update({ title: p.data.title, ...page }).eq("id", p.data.id);
  const { data, error } = await (p.data.force ? update : update.eq("updated_at", p.data.version)).select("updated_at");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) {
    const { data: now } = await supabase.from("pages").select("updated_at").eq("id", p.data.id).maybeSingle();
    if (now && !p.data.force && now.updated_at !== p.data.version) return { ok: false, conflict: true, error: "Not saved: someone else saved this page while you were writing." };
    return { ok: false, error: "You can't edit this page" };
  }
  revalidatePath("/", "layout");
  return { ok: true, version: data[0].updated_at as string };
}

/** Puts an older version back. The text it replaces goes into the history, like with every save. */
export async function restorePage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ slug: slugField, page: id, version: id }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "Bad version" };
  const supabase = await createClient();
  const { data: old } = await supabase.from("page_versions").select("title, content, content_json").eq("id", p.data.version).eq("page_id", p.data.page).maybeSingle();
  if (!old) return { ok: false, error: "That version is gone. Only the last 30 are kept." };
  const { data, error } = await supabase.from("pages").update(old).eq("id", p.data.page).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You can't edit this page" };
  revalidatePath("/", "layout");
  redirect(`/w/${p.data.slug}/pages/${p.data.page}`);
}

export async function setVisibility(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ id, visibility: z.enum(["private", "team", "space"]) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: first(p.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").update({ visibility: p.data.visibility }).eq("id", p.data.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Only the owner or an admin can change sharing" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addShare(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ page_id: id, user_id: id, can_edit: z.enum(["view", "edit"]) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "Pick a person" };
  const supabase = await createClient();
  const { error } = await supabase.from("page_shares").upsert({ page_id: p.data.page_id, user_id: p.data.user_id, can_edit: p.data.can_edit === "edit" }, { onConflict: "page_id,user_id" });
  if (error) return { ok: false, error: "Only the owner or an admin can share" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeShare(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ page_id: id, user_id: id }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "Bad share" };
  const supabase = await createClient();
  const { error } = await supabase.from("page_shares").delete().eq("page_id", p.data.page_id).eq("user_id", p.data.user_id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const slug = slugField.safeParse(form.get("slug"));
  const p = id.safeParse(form.get("id"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  if (!p.success) return { ok: false, error: "Bad page" };
  const supabase = await createClient();
  const { error } = await supabase.from("pages").delete().eq("id", p.data);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect(`/w/${slug.data}/pages`);
}
