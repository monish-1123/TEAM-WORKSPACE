"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { detectKind } from "@/lib/links";
import { REPEATS, type Repeat } from "@/lib/repeat";
import { createClient } from "@/lib/supabase/server";
import { assigneeChanges } from "@/lib/task-list";
import type { ActionResult } from "@/lib/types";
import { canCreateTasks, hasRole, requireWs } from "@/lib/workspaces";

const slugField = z.string().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/);

const https = z.string().trim().max(2000).regex(/^https:\/\//i, "Links must start with https://");

const taskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(20000),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.union([z.literal(""), z.iso.date()]).transform((v) => v || null),
  repeat: z.union([z.literal(""), z.enum(Object.keys(REPEATS) as [Repeat, ...Repeat[]])]).default("").transform((v) => v || null),
  space_id: z.union([z.literal(""), z.uuid()]).default("").transform((v) => v || null),
});

function parseTask(form: FormData, tz: string) {
  const parsed = taskSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" } as const;
  const assignees = z.array(z.uuid()).safeParse(form.getAll("assignees"));
  if (!assignees.success) return { error: "Bad assignee" } as const;
  const task = parsed.data;
  if (task.repeat) task.due_date ??= todayIn(tz); // the rhythm needs a first day
  return { error: undefined, task, assignees: [...new Set(assignees.data)] } as const;
}

export async function createTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  const { user, profile, workspace, role } = await requireWs(slug.data);
  if (!canCreateTasks(workspace, role)) return { ok: false, error: "The workspace owner has not allowed members to create tasks" };
  const p = parseTask(form, profile.timezone);
  if (p.error !== undefined) return { ok: false, error: p.error };
  const urls = String(form.get("links") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const links = z.array(https).max(10).safeParse(urls);
  if (!links.success) return { ok: false, error: links.error.issues[0].message };
  if (links.data.length && !hasRole(role, "admin") && !p.assignees.includes(user.id)) return { ok: false, error: "Only admins and assignees can add links. Assign yourself, or remove the links." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").insert({ ...p.task, workspace_id: workspace.id }).select("id").single();
  if (error) return { ok: false, error: p.task.space_id && /row-level security/.test(error.message) ? "You can't add tasks to that space" : error.message };
  // take back a half-made task, or trying again would create it twice
  const undo = async (message: string): Promise<ActionResult> => {
    await supabase.from("tasks").delete().eq("id", data.id);
    return { ok: false, error: message };
  };
  if (p.assignees.length) {
    const { error: e } = await supabase.from("task_assignees").insert(p.assignees.map((user_id) => ({ task_id: data.id, user_id })));
    if (e) return undo(e.message);
  }
  if (links.data.length) {
    const { error: e } = await supabase.from("task_links").insert(links.data.map((url) => ({ task_id: data.id, url, kind: detectKind(url) })));
    if (e) return undo(e.message);
  }
  revalidatePath("/", "layout");
  redirect(`/w/${workspace.slug}/tasks/${data.id}`);
}

/** `version` is the task's updated_at when the form was opened, `had` the people on it then. A task someone else changed since is only replaced with `force`. */
export async function updateTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  const { profile } = await requireWs(slug.data);
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const p = parseTask(form, profile.timezone);
  if (p.error !== undefined) return { ok: false, error: p.error };
  const opened = z.object({ version: z.string().min(1).max(40), had: z.array(z.uuid()) }).safeParse({ version: form.get("version"), had: form.getAll("had") });
  if (!opened.success) return { ok: false, error: "Reload the page and try again" };

  const supabase = await createClient();
  const change = supabase.from("tasks").update(p.task).eq("id", id.data);
  const { data: upd, error } = await (form.has("force") ? change : change.eq("updated_at", opened.data.version)).select("updated_at");
  if (error) return { ok: false, error: error.message };
  if (!upd.length) {
    const { data: now } = await supabase.from("tasks").select("updated_at").eq("id", id.data).maybeSingle();
    if (now && !form.has("force") && now.updated_at !== opened.data.version) return { ok: false, conflict: true, error: "Not saved: someone else changed this task while you were editing it." };
    return { ok: false, error: "Only the creator or an admin can edit this task" };
  }
  const version = upd[0].updated_at as string; // the task itself is saved now, so another try starts from here

  const { add, drop } = assigneeChanges(opened.data.had, p.assignees);
  if (add.length) {
    const { error: e } = await supabase.from("task_assignees").upsert(add.map((user_id) => ({ task_id: id.data, user_id })), { onConflict: "task_id,user_id", ignoreDuplicates: true });
    if (e) return { ok: false, error: e.message, version };
  }
  if (drop.length) {
    const { error: e } = await supabase.from("task_assignees").delete().eq("task_id", id.data).in("user_id", drop);
    if (e) return { ok: false, error: e.message, version };
  }
  revalidatePath("/", "layout");
  redirect(`/w/${slug.data}/tasks/${id.data}`, RedirectType.replace); // so Back does not reopen the old form
}

export async function setArchived(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  await requireWs(slug.data);
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const supabase = await createClient();
  const { data: r, error } = await supabase.from("tasks").update({ archived: form.get("archived") === "true" }).eq("id", id.data).select("id");
  if (error) return { ok: false, error: error.message };
  if (!r?.length) return { ok: false, error: "Not allowed" };
  revalidatePath("/", "layout");
  redirect(`/w/${slug.data}/tasks`);
}

export async function deleteTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = slugField.safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  await requireWs(slug.data);
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const supabase = await createClient();
  const { data: r, error } = await supabase.from("tasks").delete().eq("id", id.data).select("id");
  if (error) return { ok: false, error: error.message };
  if (!r?.length) return { ok: false, error: "Not allowed" };
  revalidatePath("/", "layout");
  redirect(`/w/${slug.data}/tasks`);
}

const progressSchema = z.object({
  task_id: z.uuid(),
  user_id: z.uuid(),
  progress: z.coerce.number().int().min(0).max(100),
  status: z.enum(["todo", "in_progress", "blocked", "done"]),
  note: z.string().max(2000),
});

// Shared by the task page and My day.
export async function updateProgress(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const parsed = progressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { task_id, user_id, ...fields } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_assignees").update(fields).eq("task_id", task_id).eq("user_id", user_id).select("task_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Not allowed" };
  revalidatePath("/", "layout");
  return { ok: true };
}

const linkSchema = z.object({
  task_id: z.uuid(),
  url: https,
  label: z.string().trim().max(100),
  kind: z.enum(["meet", "doc", "sheet", "slides", "drive", "github", "other"]),
});

export async function addLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const raw = Object.fromEntries(form);
  const parsed = linkSchema.safeParse({ ...raw, kind: raw.kind || detectKind(String(raw.url ?? "")) });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("task_links").insert(parsed.data);
  if (error) return { ok: false, error: "Only admins and assignees can add links" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const ids = z.object({ id: z.uuid(), task_id: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!ids.success) return { ok: false, error: "Bad link" };
  const supabase = await createClient();
  const { error } = await supabase.from("task_links").delete().eq("id", ids.data.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// Checklist and comments. Row level security decides who may write; a blocked insert comes back as an error.
export async function addChecklistItem(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ task_id: z.uuid(), text: z.string().trim().min(1, "Write something first").max(300) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("task_checklist_items").insert(p.data);
  if (error) return { ok: false, error: "You can't change this checklist" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setChecklistItem(id: string, done: boolean): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ id: z.uuid(), done: z.boolean() }).safeParse({ id, done });
  if (!p.success) return { ok: false, error: "Bad checklist item" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_checklist_items").update({ done: p.data.done }).eq("id", p.data.id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data.length) return { ok: false, error: "You can't change this checklist" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addComment(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const p = z.object({ task_id: z.uuid(), body: z.string().trim().min(1, "Write something first").max(5000) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert(p.data);
  if (error) return { ok: false, error: "You can't comment on this task" };
  revalidatePath("/", "layout");
  return { ok: true };
}

async function removeRow(table: "task_checklist_items" | "comments", id: string): Promise<ActionResult> {
  await requireUser();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Bad request" };
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data.length) return { ok: false, error: "Not allowed" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteChecklistItem(id: string) { return removeRow("task_checklist_items", id); }
export async function deleteComment(id: string) { return removeRow("comments", id); }
