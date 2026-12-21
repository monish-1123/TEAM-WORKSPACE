"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const first = (e: z.ZodError) => e.issues[0]?.message ?? "Invalid input";
const id = z.uuid();

export async function createPage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user } = await requireUser();
  const title = z.string().trim().max(200).safeParse(form.get("title") ?? "");
  if (!title.success) return { ok: false, error: first(title.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").insert({ title: title.data || "Untitled", owner_id: user.id }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/pages");
  redirect(`/pages/${data.id}?edit=1`);
}

const saveSchema = z.object({ id, title: z.string().trim().min(1, "Title is required").max(200), content: z.string().max(200000) });

export async function savePage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = saveSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: first(p.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").update({ title: p.data.title, content: p.data.content }).eq("id", p.data.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You can't edit this page" };
  revalidatePath(`/pages/${p.data.id}`);
  revalidatePath("/pages");
  return { ok: true };
}

export async function setVisibility(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ id, visibility: z.enum(["private", "team"]) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: first(p.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").update({ visibility: p.data.visibility }).eq("id", p.data.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Only the owner or an admin can change sharing" };
  revalidatePath(`/pages/${p.data.id}`);
  revalidatePath("/pages");
  return { ok: true };
}

export async function addShare(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ page_id: id, user_id: id, can_edit: z.enum(["view", "edit"]) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "Pick a person" };
  const supabase = await createClient();
  const { error } = await supabase.from("page_shares").upsert({ page_id: p.data.page_id, user_id: p.data.user_id, can_edit: p.data.can_edit === "edit" }, { onConflict: "page_id,user_id" });
  if (error) return { ok: false, error: "Only the owner or an admin can share" };
  revalidatePath(`/pages/${p.data.page_id}`);
  return { ok: true };
}

export async function removeShare(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ page_id: id, user_id: id }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: "Bad share" };
  const supabase = await createClient();
  const { error } = await supabase.from("page_shares").delete().eq("page_id", p.data.page_id).eq("user_id", p.data.user_id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/pages/${p.data.page_id}`);
  return { ok: true };
}

export async function deletePage(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = id.safeParse(form.get("id"));
  if (!p.success) return { ok: false, error: "Bad page" };
  const supabase = await createClient();
  const { error } = await supabase.from("pages").delete().eq("id", p.data);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/pages");
  redirect("/pages");
}
