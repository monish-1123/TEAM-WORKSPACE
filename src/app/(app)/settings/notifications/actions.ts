"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { appUrl, sendEmail, sendPush } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { APP_NAME } from "@/lib/names";

const prefsSchema = z.object({
  email_enabled: z.boolean(),
  push_enabled: z.boolean(),
  remind_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a valid time"),
});

export async function savePrefs(input: z.infer<typeof prefsSchema>): Promise<ActionResult> {
  const { user } = await requireUser();
  const p = prefsSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid input" };
  const supabase = await createClient();
  const { error } = await supabase.from("notification_prefs").upsert({ user_id: user.id, ...p.data }, { onConflict: "user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/settings/notifications");
  return { ok: true };
}

const subSchema = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({ p256dh: z.string().max(500), auth: z.string().max(200) }),
  userAgent: z.string().max(300).optional(),
});

export async function savePushSubscription(input: unknown): Promise<ActionResult> {
  const { user } = await requireUser();
  const s = subSchema.safeParse(input);
  if (!s.success) return { ok: false, error: "Bad subscription" };
  const supabase = await createClient();
  const { error } = await supabase.from("push_subscriptions").insert(
    { user_id: user.id, endpoint: s.data.endpoint, p256dh: s.data.keys.p256dh, auth: s.data.keys.auth, user_agent: s.data.userAgent ?? null },
  );
  if (error) return { ok: false, error: error.message };
  // enabling a device also turns the daily push on
  const { error: e } = await supabase.from("notification_prefs").upsert({ user_id: user.id, push_enabled: true }, { onConflict: "user_id" });
  if (e) return { ok: false, error: e.message };
  revalidatePath("/settings/notifications");
  return { ok: true };
}

export async function sendTest(kind: "email" | "push"): Promise<ActionResult> {
  const { user, profile } = await requireUser();
  if (kind === "email") {
    if (!profile.email) return { ok: false, error: "No email on your profile" };
    const r = await sendEmail(profile.email, `Test from ${APP_NAME}`, `This is a test reminder.\n\n${appUrl()}/dashboard\n`);
    return r.ok ? { ok: true } : { ok: false, error: r.error ?? "Email failed" };
  }
  const supabase = await createClient();
  const { data } = await supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", user.id);
  if (!data?.length) return { ok: false, error: "Enable push on this device first" };
  let sent = 0, lastError = "";
  for (const s of data) {
    const r = await sendPush(s, { title: APP_NAME, body: "Test notification", url: "/dashboard" });
    if (r.ok) sent++;
    else if (r.gone) await supabase.from("push_subscriptions").delete().eq("id", s.id);
    else lastError = r.error ?? "Push failed";
  }
  return sent ? { ok: true } : { ok: false, error: lastError || "That device is no longer subscribed" };
}
