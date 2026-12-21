"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  id: z.uuid(),
  role: z.enum(["admin", "member"]),
  club_position: z.string().trim().max(80).transform((v) => v || null),
  joined_on: z.iso.date(),
});

export async function updateMember(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...fields } = parsed.data;
  const supabase = await createClient();
  if (fields.role === "member") {
    const { data: target } = await supabase.from("profiles").select("role").eq("id", id).single();
    if (target?.role === "admin") {
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
      if ((count ?? 0) <= 1) return { ok: false, error: "Can't demote the last admin" };
    }
  }
  const { error } = await supabase.from("profiles").update(fields).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  revalidatePath("/members");
  return { ok: true };
}
