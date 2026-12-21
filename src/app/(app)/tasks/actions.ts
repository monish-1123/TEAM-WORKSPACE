"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireUser } from "@/lib/auth";
import { detectKind } from "@/lib/links";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const https = z.string().trim().max(2000).regex(/^https:\/\//i, "Links must start with https://");

const taskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(20000),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.union([z.literal(""), z.iso.date()]).transform((v) => v || null),
});

function parseTask(form: FormData) {
  const parsed = taskSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" } as const;
  const assignees = z.array(z.uuid()).safeParse(form.getAll("assignees"));
  if (!assignees.success) return { error: "Bad assignee" } as const;
  return { error: undefined, task: parsed.data, assignees: [...new Set(assignees.data)] } as const;
}

export async function createTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const p = parseTask(form);
  if (p.error !== undefined) return { ok: false, error: p.error };
  const urls = String(form.get("links") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const links = z.array(https).max(10).safeParse(urls);
  if (!links.success) return { ok: false, error: links.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").insert(p.task).select("id").single();
  if (error) return { ok: false, error: error.message };
  if (p.assignees.length) {
    const { error: e } = await supabase.from("task_assignees").insert(p.assignees.map((user_id) => ({ task_id: data.id, user_id })));
    if (e) return { ok: false, error: e.message };
  }
  if (links.data.length) {
    const { error: e } = await supabase.from("task_links").insert(links.data.map((url) => ({ task_id: data.id, url, kind: detectKind(url) })));
    if (e) return { ok: false, error: e.message };
  }
  revalidatePath("/tasks");
  redirect(`/tasks/${data.id}`);
}

export async function updateTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const p = parseTask(form);
  if (p.error !== undefined) return { ok: false, error: p.error };

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(p.task).eq("id", id.data);
  if (error) return { ok: false, error: error.message };

  // diff assignees so unchanged rows keep their progress
  const { data: existing } = await supabase.from("task_assignees").select("user_id").eq("task_id", id.data);
  const have = new Set((existing ?? []).map((r) => r.user_id as string));
  const want = new Set(p.assignees);
  const add = p.assignees.filter((u) => !have.has(u));
  const drop = [...have].filter((u) => !want.has(u));
  if (add.length) {
    const { error: e } = await supabase.from("task_assignees").insert(add.map((user_id) => ({ task_id: id.data, user_id })));
    if (e) return { ok: false, error: e.message };
  }
  if (drop.length) {
    const { error: e } = await supabase.from("task_assignees").delete().eq("task_id", id.data).in("user_id", drop);
    if (e) return { ok: false, error: e.message };
  }
  revalidatePath("/tasks");
  redirect(`/tasks/${id.data}`);
}

export async function setArchived(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ archived: form.get("archived") === "true" }).eq("id", id.data);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/tasks");
  redirect("/tasks");
}

export async function deleteTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad task id" };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id.data);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/tasks");
  redirect("/tasks");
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
  const { user, profile } = await requireUser();
  const parsed = progressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { task_id, user_id, ...fields } = parsed.data;
  if (user_id !== user.id && profile.role !== "admin") return { ok: false, error: "You can only update your own progress" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_assignees").update(fields).eq("task_id", task_id).eq("user_id", user_id).select("task_id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Not allowed" };
  revalidatePath(`/tasks/${task_id}`);
  revalidatePath("/tasks");
  revalidatePath("/my-day");
  revalidatePath("/dashboard");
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
  revalidatePath(`/tasks/${parsed.data.task_id}`);
  return { ok: true };
}

export async function removeLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireUser();
  const ids = z.object({ id: z.uuid(), task_id: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!ids.success) return { ok: false, error: "Bad link" };
  const supabase = await createClient();
  const { error } = await supabase.from("task_links").delete().eq("id", ids.data.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/tasks/${ids.data.task_id}`);
  return { ok: true };
}
