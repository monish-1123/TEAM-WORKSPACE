import type { SupabaseClient } from "@supabase/supabase-js";
import { daysUntil, todayIn } from "./dates.ts";
import { APP_NAME, firstName } from "./names.ts";

const BATCH = 500; // people at a time; Supabase returns 1,000 rows at most, whatever is asked for

const localHm = (tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

type Sent = { ok: boolean; gone?: boolean; error?: string };
type Send = {
  email: (to: string, subject: string, text: string) => Promise<Sent>;
  push: (sub: { endpoint: string; p256dh: string; auth: string }, payload: { title: string; body: string; url: string }) => Promise<Sent>;
};
type Pref = { user_id: string; email_enabled: boolean; push_enabled: boolean; remind_at: string; last_sent_on: string | null; profiles: { email: string | null; full_name: string; timezone: string } | null };
type AssignRow = { status: string; tasks: { title: string; due_date: string | null; workspace_id: string; workspaces: { name: string; kind: string } } };

/** Sends today's reminder to everyone whose time has come. Needs the admin client. One person's trouble never stops the others. */
export async function sendReminders(db: SupabaseClient, send: Send, url: string) {
  const summary = { checked: 0, sent: 0, emails: 0, pushes: 0, removedSubs: 0, errors: [] as string[] };
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await db.from("notification_prefs").select("*, profiles(email, full_name, timezone)")
      .or("email_enabled.eq.true,push_enabled.eq.true").order("user_id").range(from, from + BATCH - 1);
    if (error) throw error;
    summary.checked += data.length;
    for (const pref of data as unknown as Pref[]) {
      try { await remind(pref); } catch (e) { summary.errors.push(`person: ${(e as Error).message ?? "failed"}`); }
    }
    if (data.length < BATCH) return summary;
  }

  async function remind(pref: Pref) {
    const profile = pref.profiles;
    if (!profile) return;
    const tz = profile.timezone, today = todayIn(tz);
    if (pref.last_sent_on === today || localHm(tz) < pref.remind_at.slice(0, 5)) return;

    // everyone's tasks in one go would be cut off at 1,000, and the rest of the people would get nothing
    const [tasks, teams, subs] = await Promise.all([
      db.from("task_assignees").select("status, tasks!inner(title, due_date, archived, workspace_id, workspaces(name, kind))").eq("user_id", pref.user_id).neq("status", "done").eq("tasks.archived", false),
      db.from("workspace_members").select("workspace_id").eq("user_id", pref.user_id),
      db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", pref.user_id),
    ]);
    const failed = tasks.error ?? teams.error ?? subs.error;
    if (failed) throw failed; // not marked as sent, so the next run tries again

    // claim today first so overlapping runs never send twice
    const claim = await db.from("notification_prefs").update({ last_sent_on: today }).eq("user_id", pref.user_id).or(`last_sent_on.is.null,last_sent_on.lt.${today}`).select("user_id");
    if (claim.error) throw claim.error;
    if (!claim.data.length) return;

    // people keep their assignments after leaving a workspace, but must not get its task titles
    const mine = (tasks.data as unknown as AssignRow[]).filter((r) => teams.data!.some((m) => m.workspace_id === r.tasks.workspace_id));
    const days = (r: AssignRow) => (r.tasks.due_date ? daysUntil(r.tasks.due_date, tz) : 1);
    const overdue = mine.filter((r) => days(r) < 0), dueToday = mine.filter((r) => days(r) === 0);
    const inProgress = mine.filter((r) => days(r) > 0 && r.status === "in_progress");
    if (!overdue.length && !dueToday.length && !inProgress.length) return;

    const section = (label: string, rows: AssignRow[]) => (rows.length ? `${label}:\n${rows.map((r) => `- ${r.tasks.title} (${r.tasks.workspaces.kind === "personal" ? "Personal space" : r.tasks.workspaces.name})`).join("\n")}\n\n` : "");
    const text = `Good morning, ${firstName(profile.full_name)}.\n\n${section("Overdue", overdue)}${section("Due today", dueToday)}${section("In progress", inProgress)}Plan your day: ${url}/dashboard\n`;
    const body = `${overdue.length} overdue, ${dueToday.length} due today, ${inProgress.length} in progress`;
    let sent = 0, errors = 0;

    if (pref.email_enabled && profile.email) {
      const r = await send.email(profile.email, `Your day in ${APP_NAME}`, text);
      if (r.ok) { summary.emails++; sent++; } else { summary.errors.push(`email: ${r.error}`); errors++; }
    }
    if (pref.push_enabled) {
      for (const s of subs.data!) {
        const r = await send.push(s, { title: "Plan your day", body, url: "/dashboard" });
        if (r.ok) { summary.pushes++; sent++; }
        else if (r.gone) { await db.from("push_subscriptions").delete().eq("id", s.id); summary.removedSubs++; }
        else { summary.errors.push(`push: ${r.error}`); errors++; }
      }
    }
    if (sent) summary.sent++;
    // nothing got through: give the day back, so the next run tries again
    else if (errors) await db.from("notification_prefs").update({ last_sent_on: pref.last_sent_on }).eq("user_id", pref.user_id);
  }
}
