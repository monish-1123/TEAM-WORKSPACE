"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  plan: z.string().max(5000),
  done: z.string().max(5000),
  blockers: z.string().max(5000),
  focus_minutes: z.coerce.number().int().min(0).max(1440),
  mood: z.union([z.literal(""), z.coerce.number().int().min(1).max(5)]).transform((v) => (v === "" ? null : v)),
});

export async function saveCheckin(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user, profile } = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const supabase = await createClient();
  // one row per user per day: upsert, never duplicate
  const { error } = await supabase
    .from("daily_checkins")
    .upsert({ user_id: user.id, day: todayIn(profile.timezone), ...parsed.data }, { onConflict: "user_id,day" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/my-day");
  return { ok: true };
}
