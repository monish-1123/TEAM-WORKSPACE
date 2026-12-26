"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { hasRole, requireWs } from "@/lib/workspaces";

const slugField = z.string().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/);
const access = z.enum(["open", "closed", "private", "admins"]);
const base = {
  slug: slugField,
  name: z.string().trim().min(1, "Name is required").max(80),
  icon: z.string().max(16),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string().trim().max(500),
  access,
};
const createSchema = z.object({ ...base, parent: z.union([z.literal(""), z.uuid()]), several: z.string().max(2000) });

export async function createSpace(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const p = createSchema.safeParse({
    slug: form.get("slug"), name: form.get("name"), icon: String(form.get("icon") ?? ""), color: form.get("color"),
    description: String(form.get("description") ?? ""), access: form.get("access"), parent: String(form.get("parent") ?? ""), several: String(form.get("several") ?? ""),
  });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { user, workspace, role } = await requireWs(p.data.slug);
  if (role === "viewer") return { ok: false, error: "Viewers cannot create spaces" };
  if (!hasRole(role, "admin") && !workspace.members_can_create_spaces) return { ok: false, error: "Only admins can create spaces here" };
  if (p.data.access === "admins" && !hasRole(role, "admin")) return { ok: false, error: "Only admins can make an admins-only space" };
  const supabase = await createClient();
  const row = (name: string, extra: Record<string, unknown> = {}) => ({
    workspace_id: workspace.id, parent_space_id: p.data.parent || null, name, icon: p.data.icon, color: p.data.color,
    description: p.data.description, access: p.data.access, created_by: user.id, ...extra,
  });
  const { data, error } = await supabase.from("spaces").insert(row(p.data.name)).select("id").single();
  if (error) return { ok: false, error: error.message };
  // "Create several": extra sub-spaces under the new space, same access, one per line
  const kids = [...new Set(p.data.several.split("\n").map((l) => l.trim().slice(0, 80)).filter(Boolean))].slice(0, 30);
  if (kids.length) {
    const { error: e } = await supabase.from("spaces").insert(kids.map((name, i) => ({ ...row(name, { parent_space_id: data.id, position: i }) })));
    if (e) { await supabase.from("spaces").delete().eq("id", data.id); return { ok: false, error: e.message }; } // or trying again would create it twice
  }
  revalidatePath("/", "layout");
  redirect(`/w/${workspace.slug}/s/${data.id}`);
}

const updateSchema = z.object({ ...base, id: z.uuid() });

export async function updateSpace(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const p = updateSchema.safeParse({
    slug: form.get("slug"), id: form.get("id"), name: form.get("name"), icon: String(form.get("icon") ?? ""), color: form.get("color"),
    description: String(form.get("description") ?? ""), access: form.get("access"),
  });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { role } = await requireWs(p.data.slug);
  if (p.data.access === "admins" && !hasRole(role, "admin")) return { ok: false, error: "Only admins can make an admins-only space" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("spaces").update({ name: p.data.name, icon: p.data.icon, color: p.data.color, description: p.data.description, access: p.data.access }).eq("id", p.data.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Only the space owner can change this" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteSpace(slug: string, id: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !z.uuid().safeParse(id).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  // the space and everything below it: `path` holds a space's ancestors and itself
  // shortcut: a private sub-space the caller cannot see stays behind for its own members, delete by path in a database function if that matters
  const { data: tree, error: e } = await supabase.from("spaces").select("id, name").contains("path", [id]).is("deleted_at", null);
  if (e) return { ok: false, error: e.message };
  const roles = await Promise.all(tree.map((s) => supabase.rpc("space_role", { sp: s.id })));
  const kept = tree.filter((_, i) => roles[i].data !== "owner");
  if (!tree.length || kept.some((s) => s.id === id)) return { ok: false, error: "Only the space owner can delete this" };
  if (kept.length) return { ok: false, error: `You don't own the sub-space "${kept[0].name}", so it can't be deleted with this one. Ask a workspace admin.` };
  const { error } = await supabase.from("spaces").update({ deleted_at: new Date().toISOString() }).in("id", tree.map((s) => s.id));
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect(`/w/${slug}`);
}

export async function addSpaceMember(slug: string, spaceId: string, userId: string, role: string): Promise<ActionResult> {
  const r = z.enum(["owner", "editor", "commenter", "viewer"]).safeParse(role);
  if (!slugField.safeParse(slug).success || !z.uuid().safeParse(spaceId).success || !z.uuid().safeParse(userId).success || !r.success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { error } = await supabase.from("space_members").upsert({ space_id: spaceId, user_id: userId, role: r.data }, { onConflict: "space_id,user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeSpaceMember(slug: string, spaceId: string, userId: string): Promise<ActionResult> {
  if (!slugField.safeParse(slug).success || !z.uuid().safeParse(spaceId).success || !z.uuid().safeParse(userId).success) return { ok: false, error: "Bad request" };
  await requireWs(slug);
  const supabase = await createClient();
  const { data, error } = await supabase.from("space_members").delete().eq("space_id", spaceId).eq("user_id", userId).select("user_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Not allowed" };
  revalidatePath("/", "layout");
  return { ok: true };
}
