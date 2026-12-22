"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const input = z.object({ kind: z.enum(["task", "page"]), id: z.uuid(), on: z.boolean() });

export async function setStar(kind: "task" | "page", id: string, on: boolean): Promise<ActionResult> {
  const { user } = await requireUser();
  const p = input.safeParse({ kind, id, on });
  if (!p.success) return { ok: false, error: "Bad item" };
  const supabase = await createClient();
  if (!on) {
    const { error } = await supabase.from("favorites").delete().eq("user_id", user.id).eq("kind", kind).eq("item_id", id);
    if (error) return { ok: false, error: error.message };
  } else {
    // RLS decides whether the person can see the item; the workspace comes from the row, never from the client
    const { data } = await supabase.from(kind === "task" ? "tasks" : "pages").select("workspace_id").eq("id", id).maybeSingle();
    if (!data) return { ok: false, error: "Not found" };
    const { error } = await supabase.from("favorites").upsert({ user_id: user.id, workspace_id: data.workspace_id, kind, item_id: id });
    if (error) return { ok: false, error: error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
