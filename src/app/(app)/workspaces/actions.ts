"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace, hasRole } from "@/lib/workspaces";
import type { ActionResult } from "@/lib/types";

const slugRe = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

const createSchema = z.object({
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(50),
  slug: z.string().min(3, "Web address needs at least 3 characters").max(40).regex(slugRe, "Use lowercase letters, numbers and dashes"),
  icon: z.string().max(16),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string().trim().max(160),
  category: z.enum(["society", "engineering", "startup", "class", "event", "personal", "other"]),
  membersCanCreateTasks: z.boolean(),
  viewersCanComment: z.boolean(),
});

export async function checkSlug(slug: string): Promise<boolean> {
  await requireUser();
  if (!slugRe.test(slug) || slug.length < 3 || slug.length > 40) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("slug_available", { p_slug: slug });
  return data === true;
}

export async function createWorkspace(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const parsed = createSchema.safeParse({
    name: form.get("name"),
    slug: form.get("slug"),
    icon: String(form.get("icon") ?? ""),
    color: form.get("color"),
    description: String(form.get("description") ?? ""),
    category: form.get("category"),
    membersCanCreateTasks: form.get("membersCanCreateTasks") === "1",
    viewersCanComment: form.get("viewersCanComment") === "1",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_workspace", {
    p_name: v.name, p_slug: v.slug, p_icon: v.icon, p_color: v.color, p_description: v.description,
    p_category: v.category, p_visibility: "invite",
    p_members_can_create_tasks: v.membersCanCreateTasks, p_viewers_can_comment: v.viewersCanComment,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect(`/w/${v.slug}`);
}

const flagSchema = z.object({
  slug: z.string().regex(slugRe),
  key: z.enum(["members_can_create_tasks", "viewers_can_comment", "members_can_create_spaces"]),
  value: z.boolean(),
});

/** Permission switches. Only the owner may change "members can create tasks"; admins may change the rest. */
export async function setWorkspaceFlag(input: z.infer<typeof flagSchema>): Promise<ActionResult> {
  const { user } = await requireUser();
  const p = flagSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Bad request" };
  const { workspace, role } = await getWorkspace(p.data.slug, user.id);
  const needed = p.data.key === "members_can_create_tasks" ? "owner" : "admin";
  if (!hasRole(role, needed)) {
    return { ok: false, error: needed === "owner" ? "Only the workspace owner can change this" : "Only admins can change this" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").update({ [p.data.key]: p.data.value }).eq("id", workspace.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You are not allowed to change this" };
  revalidatePath(`/w/${p.data.slug}`, "layout");
  return { ok: true };
}

const generalSchema = z.object({
  slug: z.string().regex(slugRe),
  name: z.string().trim().min(2, "Name needs at least 2 characters").max(50),
  description: z.string().trim().max(160),
});

export async function saveWorkspaceGeneral(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user } = await requireUser();
  const p = generalSchema.safeParse({ slug: form.get("slug"), name: form.get("name"), description: String(form.get("description") ?? "") });
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { workspace, role } = await getWorkspace(p.data.slug, user.id);
  if (!hasRole(role, "admin")) return { ok: false, error: "Only admins can change this" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").update({ name: p.data.name, description: p.data.description }).eq("id", workspace.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You are not allowed to change this" };
  revalidatePath(`/w/${p.data.slug}`, "layout");
  return { ok: true };
}
