"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getWorkspace, hasRole } from "@/lib/workspaces";
import { addDays } from "date-fns";
import { templateById, type WorkspaceTemplate } from "@/lib/templates";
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
  template: z.string().max(30),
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
    template: String(form.get("template") ?? "blank"),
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
  const tpl = templateById(v.template);
  if (tpl.id !== "blank") {
    const r = await applyTemplate(v.slug, tpl);
    if (!r.ok) return { ok: false, error: `Workspace created, but the template failed: ${r.error}` };
  }
  revalidatePath("/", "layout");
  redirect(`/w/${v.slug}`);
}

/** Inserts a template's labels, spaces, pages and tasks. Runs as the signed-in owner, so RLS still applies. */
async function applyTemplate(slug: string, tpl: WorkspaceTemplate): Promise<ActionResult> {
  const { user } = await requireUser();
  const { workspace } = await getWorkspace(slug, user.id);
  const supabase = await createClient();
  const fail = (m: string): ActionResult => ({ ok: false, error: m });
  const labelId = new Map<string, string>();
  if (tpl.labels.length) {
    const { data, error } = await supabase.from("labels").insert(tpl.labels.map((l) => ({ ...l, workspace_id: workspace.id }))).select("id, name");
    if (error) return fail(error.message);
    for (const l of data ?? []) labelId.set(l.name as string, l.id as string);
  }
  const spaceId = new Map<string, string>();
  for (const [i, s] of tpl.spaces.entries()) {
    const base = { workspace_id: workspace.id, icon: s.icon, color: s.color, access: s.access ?? "open", created_by: user.id };
    const { data, error } = await supabase.from("spaces").insert({ ...base, name: s.name, position: i }).select("id").single();
    if (error) return fail(error.message);
    spaceId.set(s.name, data.id as string);
    if (s.children?.length) {
      const { error: e } = await supabase.from("spaces").insert(s.children.map((name, j) => ({ ...base, name, parent_space_id: data.id, position: j })));
      if (e) return fail(e.message);
    }
  }
  if (tpl.pages.length) {
    const { error } = await supabase.from("pages").insert(tpl.pages.map((p) => {
      const sp = p.space ? spaceId.get(p.space) : undefined;
      return { title: p.title, content: p.content, owner_id: user.id, workspace_id: workspace.id, ...(sp ? { space_id: sp, visibility: "space" } : { visibility: "team" }) };
    }));
    if (error) return fail(error.message);
  }
  for (const t of tpl.tasks) {
    const { data, error } = await supabase.from("tasks").insert({
      title: t.title, description: t.description ?? "", priority: t.priority, workspace_id: workspace.id,
      due_date: t.dueInDays === undefined ? null : addDays(new Date(), t.dueInDays).toISOString().slice(0, 10),
    }).select("id").single();
    if (error) return fail(error.message);
    const lid = t.label ? labelId.get(t.label) : undefined;
    if (lid) {
      const { error: e } = await supabase.from("task_labels").insert({ task_id: data.id, label_id: lid });
      if (e) return fail(e.message);
    }
  }
  return { ok: true };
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

// ---------- invites and members ----------
const roleSchema = z.enum(["admin", "member", "viewer"]);

export async function createInvite(slug: string, role: string): Promise<ActionResult & { code?: string }> {
  const { user } = await requireUser();
  const r = roleSchema.safeParse(role);
  if (!r.success || !slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const { workspace, role: mine } = await getWorkspace(slug, user.id);
  if (!hasRole(mine, "admin") && !(workspace.who_can_invite === "members" && hasRole(mine, "member"))) return { ok: false, error: "You cannot invite people here" };
  if (r.data === "admin" && !hasRole(mine, "admin")) return { ok: false, error: "Only admins can invite admins" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_invites")
    .insert({ workspace_id: workspace.id, role: r.data, expires_at: new Date(Date.now() + 7 * 864e5).toISOString() })
    .select("code").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/w/${slug}/settings`);
  return { ok: true, code: data.code as string };
}

export async function revokeInvite(slug: string, id: string): Promise<ActionResult> {
  await requireUser();
  if (!z.uuid().safeParse(id).success || !slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_invites").update({ revoked_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "You are not allowed to do that" };
  revalidatePath(`/w/${slug}/settings`);
  return { ok: true };
}

export async function acceptInvite(code: string): Promise<ActionResult> {
  await requireUser();
  if (!/^[0-9a-f]{32,128}$/i.test(code)) return { ok: false, error: "This invite is not valid any more" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invite", { p_code: code });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect(`/w/${data as string}`);
}

export async function setMemberRole(slug: string, userId: string, role: string): Promise<ActionResult> {
  const { user } = await requireUser();
  const r = roleSchema.safeParse(role);
  if (!r.success || !z.uuid().safeParse(userId).success || !slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const { workspace, role: mine } = await getWorkspace(slug, user.id);
  if (!hasRole(mine, "admin")) return { ok: false, error: "Only admins can change roles" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_members").update({ role: r.data }).eq("workspace_id", workspace.id).eq("user_id", userId).select("user_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "That person's role cannot be changed" };
  revalidatePath(`/w/${slug}/settings`);
  return { ok: true };
}

export async function removeMember(slug: string, userId: string): Promise<ActionResult> {
  const { user } = await requireUser();
  if (!z.uuid().safeParse(userId).success || !slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const { workspace, role: mine } = await getWorkspace(slug, user.id);
  if (!hasRole(mine, "admin")) return { ok: false, error: "Only admins can remove people" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspace_members").delete().eq("workspace_id", workspace.id).eq("user_id", userId).select("user_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "That person cannot be removed" };
  revalidatePath(`/w/${slug}/settings`);
  return { ok: true };
}

export async function leaveWorkspace(slug: string): Promise<ActionResult> {
  const { user } = await requireUser();
  if (!slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const { workspace } = await getWorkspace(slug, user.id);
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_workspace", { ws: workspace.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function transferOwnership(slug: string, newOwner: string): Promise<ActionResult> {
  const { user } = await requireUser();
  if (!slugRe.test(slug) || !z.uuid().safeParse(newOwner).success) return { ok: false, error: "Bad request" };
  const { workspace } = await getWorkspace(slug, user.id);
  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_ownership", { ws: workspace.id, new_owner: newOwner });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteWorkspace(slug: string, typedName: string): Promise<ActionResult> {
  const { user } = await requireUser();
  if (!slugRe.test(slug)) return { ok: false, error: "Bad request" };
  const { workspace, role } = await getWorkspace(slug, user.id);
  if (role !== "owner") return { ok: false, error: "Only the owner can delete a workspace" };
  if (typedName !== workspace.name) return { ok: false, error: "The name does not match" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").delete().eq("id", workspace.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "This workspace cannot be deleted" };
  revalidatePath("/", "layout");
  redirect("/workspaces");
}
