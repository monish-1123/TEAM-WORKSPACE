// run: node src/lib/reminders.check.mjs
import assert from "node:assert/strict";
import { addDays, todayIn } from "./dates.ts";
import { sendReminders } from "./reminders.ts";

const tz = "Asia/Kolkata", today = todayIn(tz);
const get = (row, path) => path.split(".").reduce((o, k) => o?.[k], row);
// a stand-in for Supabase that, like the real one, never returns more than 1,000 rows
const fake = (tables, broken = () => false) => ({ tables, from: (name) => {
  const keep = []; let change, order, span, remove;
  const q = {
    select: () => q, update: (v) => { change = v; return q; }, delete: () => { remove = true; return q; },
    eq: (k, v) => { keep.push((r) => get(r, k) === v); return q; }, neq: (k, v) => { keep.push((r) => get(r, k) !== v); return q; },
    or: (s) => { const parts = s.split(",").map((p) => p.split(".")); keep.push((r) => parts.some(([k, op, v]) => (op === "is" ? r[k] === null : op === "lt" ? r[k] !== null && r[k] < v : String(r[k]) === v))); return q; },
    order: (k) => { order = k; return q; }, range: (a, b) => { span = [a, b + 1]; return q; },
    then: (done) => {
      let rows = tables[name].filter((r) => keep.every((f) => f(r)));
      if (broken(name, rows)) return done({ data: null, error: new Error(`${name} is down`) });
      if (order) rows.sort((a, b) => (a[order] < b[order] ? -1 : 1));
      if (change) rows.forEach((r) => Object.assign(r, change));
      if (remove) tables[name] = tables[name].filter((r) => !rows.includes(r));
      rows = (span ? rows.slice(...span) : rows).slice(0, 1000);
      done({ data: rows.map((r) => ({ ...r })), error: null });
    },
  };
  return q;
} });

const id = (n) => `u${String(n).padStart(4, "0")}`;
const task = (user, title, due, team = "w", status = "todo") => ({ user_id: user, status, tasks: { title, due_date: due, archived: false, workspace_id: team, workspaces: { name: "Club", kind: "team" } } });
const person = (n, more = {}) => ({ user_id: id(n), email_enabled: true, push_enabled: false, remind_at: "00:00:00", last_sent_on: null, profiles: { email: `${id(n)}@example.test`, full_name: "Asha Rao", timezone: tz }, ...more });
const run = async (db, ok = () => true) => {
  const mails = new Map();
  const summary = await sendReminders(db, { email: async (to, _, text) => { if (!ok(to)) return { ok: false, error: "quota" }; mails.set(to.split("@")[0], [...(mails.get(to.split("@")[0]) ?? []), text]); return { ok: true }; }, push: async () => ({ ok: false, gone: true }) }, "https://app.test");
  return { mails, summary };
};

// 1,200 people with 3 tasks each: more people and more tasks than one response holds, and everyone gets all of theirs, once
const many = Array.from({ length: 1200 }, (_, n) => n);
const big = fake({
  notification_prefs: many.map((n) => person(n)), workspace_members: many.map((n) => ({ user_id: id(n), workspace_id: "w" })), push_subscriptions: [],
  task_assignees: many.flatMap((n) => [task(id(n), `late ${n}`, addDays(today, -1)), task(id(n), `now ${n}`, today), task(id(n), `next ${n}`, addDays(today, 5), "w", "in_progress")]),
});
const first = await run(big);
assert.equal(first.mails.size, 1200);
for (const n of many) assert.deepEqual(first.mails.get(id(n)).map((t) => ["late", "now", "next"].every((w) => t.includes(`- ${w} ${n} (Club)`))), [true]);
assert.deepEqual([first.summary.checked, first.summary.sent, first.summary.errors.length], [1200, 1200, 0]);
assert.equal((await run(big)).mails.size, 0); // the next run, 15 minutes later

// each of these has their own trouble, and the last person still gets the reminder
const db = fake({
  notification_prefs: [person(1, { profiles: { email: "x@example.test", full_name: "", timezone: "Not/AZone" } }), person(2), person(3), person(4), person(5, { email_enabled: false, push_enabled: true }), person(6, { remind_at: "24:00:00" }), person(7)],
  workspace_members: [2, 3, 5, 6, 7].map((n) => ({ user_id: id(n), workspace_id: "w" })), // 4 has left the team
  push_subscriptions: [{ id: "s", user_id: id(5), endpoint: "", p256dh: "", auth: "" }],
  task_assignees: [2, 3, 4, 5, 6, 7].map((n) => task(id(n), "job", today)),
}, (name, rows) => name === "task_assignees" && rows[0]?.user_id === id(2));
const mixed = await run(db, (to) => !to.startsWith(id(3)));
assert.deepEqual([...mixed.mails.keys()], [id(7)]);
assert.equal(mixed.summary.errors.length, 3); // the timezone, the tasks that could not be read, the email that failed
const marks = Object.fromEntries(db.tables.notification_prefs.map((p) => [p.user_id, p.last_sent_on]));
assert.deepEqual([marks[id(2)], marks[id(3)], marks[id(6)], marks[id(7)]], [null, null, null, today]); // 2 and 3 are tried again, 6 is not due yet
assert.equal(db.tables.push_subscriptions.length, 0); // the browser had unsubscribed

// when the list of people cannot be read, the job says so
await assert.rejects(run(fake({ notification_prefs: [] }, () => true)));
console.log("reminders ok");
