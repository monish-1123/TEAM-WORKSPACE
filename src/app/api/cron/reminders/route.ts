import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { daysUntil, todayIn } from "@/lib/dates";
import { appUrl, sendEmail, sendPush } from "@/lib/notify";
import { removeOrphans } from "@/lib/page-files";
import { createAdminClient } from "@/lib/supabase/admin";
import { APP_NAME, firstName } from "@/lib/names";

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(given), digest(`Bearer ${secret}`));
}

const localHm = (tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

type AssignRow = { user_id: string; status: string; tasks: { id: string; title: string; due_date: string | null; workspace_id: string; workspaces: { name: string; kind: string } } };

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ error: "SUPABASE_SECRET_KEY missing" }, { status: 500 });

  const db = createAdminClient();
  const files = await removeOrphans(db);
  const { data: prefs, error } = await db.from("notification_prefs").select("*").or("email_enabled.eq.true,push_enabled.eq.true");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const summary = { checked: prefs?.length ?? 0, sent: 0, emails: 0, pushes: 0, removedSubs: 0, removedFiles: files.removed, errors: files.error ? [files.error] : [] };
  if (!prefs?.length) return NextResponse.json(summary);

  const ids = prefs.map((p) => p.user_id);
  const [pr, as, subs, wm] = await Promise.all([
    db.from("profiles").select("id, email, full_name, timezone").in("id", ids),
    db.from("task_assignees").select("user_id, status, tasks!inner(id, title, due_date, archived, workspace_id, workspaces(name, kind))").in("user_id", ids).neq("status", "done").eq("tasks.archived", false),
    db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth").in("user_id", ids),
    db.from("workspace_members").select("user_id, workspace_id").in("user_id", ids),
  ]);
  // stop before anyone is marked as sent; the next run tries again
  const failed = pr.error ?? as.error ?? subs.error ?? wm.error;
  if (failed) return NextResponse.json({ error: failed.message }, { status: 500 });
  const profiles = new Map((pr.data ?? []).map((p) => [p.id as string, p]));
  // people keep their assignments after leaving a workspace, but must not get its task titles
  const memberships = new Set((wm.data ?? []).map((m) => `${m.user_id} ${m.workspace_id}`));
  const assignments = ((as.data ?? []) as unknown as AssignRow[]).filter((r) => memberships.has(`${r.user_id} ${r.tasks.workspace_id}`));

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

    const section = (label: string, rows: AssignRow[]) => (rows.length ? `${label}:\n${rows.map((r) => `- ${r.tasks.title} (${r.tasks.workspaces.kind === "personal" ? "Personal space" : r.tasks.workspaces.name})`).join("\n")}\n\n` : "");
    const link = `${appUrl()}/dashboard`;
    const text = `Good morning, ${firstName(profile.full_name as string)}.\n\n${section("Overdue", overdue)}${section("Due today", dueToday)}${section("In progress", inProgress)}Plan your day: ${link}\n`;
    const body = `${overdue.length} overdue, ${dueToday.length} due today, ${inProgress.length} in progress`;
    let sent = 0, errors = 0;

    if (pref.email_enabled && profile.email) {
      const r = await sendEmail(profile.email as string, `Your day in ${APP_NAME}`, text);
      if (r.ok) { summary.emails++; sent++; } else { summary.errors.push(`email: ${r.error}`); errors++; }
    }
    if (pref.push_enabled) {
      for (const s of (subs.data ?? []).filter((x) => x.user_id === pref.user_id)) {
        const r = await sendPush(s, { title: "Plan your day", body, url: "/dashboard" });
        if (r.ok) { summary.pushes++; sent++; }
        else if (r.gone) { await db.from("push_subscriptions").delete().eq("id", s.id); summary.removedSubs++; }
        else { summary.errors.push(`push: ${r.error}`); errors++; }
      }
    }
    if (sent) summary.sent++;
    // nothing got through: give the day back, so the next run tries again
    else if (errors) await db.from("notification_prefs").update({ last_sent_on: pref.last_sent_on }).eq("user_id", pref.user_id);
  }
  return NextResponse.json(summary);
}
