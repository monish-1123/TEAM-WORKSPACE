import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { daysUntil, todayIn } from "@/lib/dates";
import { appUrl, sendEmail, sendPush } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(given), digest(`Bearer ${secret}`));
}

const localHm = (tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

type AssignRow = { user_id: string; status: string; tasks: { id: string; title: string; due_date: string | null } };

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ error: "SUPABASE_SECRET_KEY missing" }, { status: 500 });

  const db = createAdminClient();
  const { data: prefs, error } = await db.from("notification_prefs").select("*").or("email_enabled.eq.true,push_enabled.eq.true");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const summary = { checked: prefs?.length ?? 0, sent: 0, emails: 0, pushes: 0, removedSubs: 0, errors: [] as string[] };
  if (!prefs?.length) return NextResponse.json(summary);

  const ids = prefs.map((p) => p.user_id);
  const [pr, as, subs] = await Promise.all([
    db.from("profiles").select("id, email, full_name, timezone").in("id", ids),
    db.from("task_assignees").select("user_id, status, tasks!inner(id, title, due_date, archived)").in("user_id", ids).neq("status", "done").eq("tasks.archived", false),
    db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth").in("user_id", ids),
  ]);
  const profiles = new Map((pr.data ?? []).map((p) => [p.id as string, p]));
  const assignments = (as.data ?? []) as unknown as AssignRow[];

  for (const pref of prefs) {
    const profile = profiles.get(pref.user_id);
    if (!profile) continue;
    const tz = profile.timezone as string;
    const today = todayIn(tz);
    if (pref.last_sent_on === today || localHm(tz) < String(pref.remind_at).slice(0, 5)) continue;

    // claim today first so overlapping runs never send twice
    const { data: claimed } = await db.from("notification_prefs").update({ last_sent_on: today }).eq("user_id", pref.user_id).or(`last_sent_on.is.null,last_sent_on.lt.${today}`).select("user_id");
    if (!claimed?.length) continue;

    const mine = assignments.filter((r) => r.user_id === pref.user_id);
    const dayOf = (r: AssignRow) => (r.tasks.due_date ? daysUntil(r.tasks.due_date, tz) : null);
    const overdue = mine.filter((r) => (dayOf(r) ?? 0) < 0 && dayOf(r) !== null);
    const dueToday = mine.filter((r) => dayOf(r) === 0);
    const inProgress = mine.filter((r) => r.status === "in_progress" && !overdue.includes(r) && !dueToday.includes(r));
    if (!overdue.length && !dueToday.length && !inProgress.length) continue;

    const section = (label: string, rows: AssignRow[]) => (rows.length ? `${label}:\n${rows.map((r) => `- ${r.tasks.title}`).join("\n")}\n\n` : "");
    const link = `${appUrl()}/my-day`;
    const text = `Good morning, ${(profile.full_name as string).split(" ")[0] || "there"}.\n\n${section("Overdue", overdue)}${section("Due today", dueToday)}${section("In progress", inProgress)}Plan your day: ${link}\n`;
    const body = `${overdue.length} overdue, ${dueToday.length} due today, ${inProgress.length} in progress`;
    summary.sent++;

    if (pref.email_enabled && profile.email) {
      const r = await sendEmail(profile.email as string, "Your day in Team Workspace", text);
      if (r.ok) summary.emails++; else summary.errors.push(`email: ${r.error}`);
    }
    if (pref.push_enabled) {
      for (const s of (subs.data ?? []).filter((x) => x.user_id === pref.user_id)) {
        const r = await sendPush(s, { title: "Plan your day", body, url: "/my-day" });
        if (r.ok) summary.pushes++;
        else if (r.gone) { await db.from("push_subscriptions").delete().eq("id", s.id); summary.removedSubs++; }
        else summary.errors.push(`push: ${r.error}`);
      }
    }
  }
  return NextResponse.json(summary);
}
