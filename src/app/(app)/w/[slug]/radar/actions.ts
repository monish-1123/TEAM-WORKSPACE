"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hasRole, requireWs } from "@/lib/workspaces";
import { parseRepo } from "@/lib/github";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function addRepo(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = z.string().regex(/^[a-z0-9-]{3,40}$/).safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  const { workspace, role } = await requireWs(slug.data);
  if (!hasRole(role, "admin")) return { ok: false, error: "Only admins can add repos" };
  const r = parseRepo(String(form.get("repo") ?? ""));
  if (!r) return { ok: false, error: "Use owner/name or a github.com URL" };
  const supabase = await createClient();
  const { error } = await supabase.from("repos").insert({ owner: r.owner, name: r.name, workspace_id: workspace.id });
  if (error) return { ok: false, error: error.code === "23505" ? "Already added" : error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeRepo(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const slug = z.string().regex(/^[a-z0-9-]{3,40}$/).safeParse(form.get("slug"));
  if (!slug.success) return { ok: false, error: "Bad workspace" };
  const { role } = await requireWs(slug.data);
  if (!hasRole(role, "admin")) return { ok: false, error: "Only admins can remove repos" };
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { ok: false, error: "Bad repo" };
  const supabase = await createClient();
  const { error } = await supabase.from("repos").delete().eq("id", id.data);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
