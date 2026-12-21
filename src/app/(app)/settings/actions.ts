"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TIMEZONES } from "@/lib/timezones";
import type { ActionResult } from "@/lib/types";

const schema = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(100),
  github_username: z.string().trim().max(39).regex(/^[a-zA-Z0-9-]*$/, "GitHub usernames use letters, numbers and dashes").transform((v) => v || null),
  timezone: z.string().refine((z) => { try { Intl.DateTimeFormat(undefined, { timeZone: z }); return true; } catch { return false; } }, "Unknown timezone"),
});

export async function saveProfile(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { user } = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveTimezone(timezone: string): Promise<ActionResult> {
  const { user } = await requireUser();
  if (!TIMEZONES.includes(timezone) && !z.string().max(64).regex(/^[A-Za-z_]+(\/[A-Za-z_+-]+)*$/).safeParse(timezone).success) {
    return { ok: false, error: "Bad timezone" };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ timezone }).eq("id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
