// run: node src/lib/rules.check.mjs
import assert from "node:assert/strict";
import { COLORS, colorOf } from "./colors.ts";
import { addMonths, dueTone, monthDays } from "./dates.ts";
import { firstName } from "./names.ts";
import { progressFor, statusFor } from "./progress.ts";
import { arrangeRows } from "./table-rows.ts";
import { columnOf } from "./task-column.ts";
import { assigneeChanges, currentTasks, facesOf, soonestFirst } from "./task-list.ts";
import { workOrder } from "./work-order.ts";

// colours: a picked one is kept, an unpicked one comes from the name, and white text is readable on each
assert.equal(colorOf("Events", "#123456"), "#123456");
assert.equal(colorOf("Events", "#64748b"), colorOf("Events"));
assert.ok(new Set(["Events", "Sponsors", "Design", "General", "Admin", "Members"].map((n) => colorOf(n))).size > 3);
for (const [hex, name] of COLORS) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  assert.ok(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5, name);
}
assert.deepEqual([-1, 0, 2, 3, 7, 8].map(dueTone), ["danger", "warning", "warning", "primary", "primary", "neutral"]);

assert.equal(statusFor(100, "in_progress"), "done");
assert.equal(statusFor(100, "blocked"), "blocked");
assert.equal(statusFor(50, "done"), "in_progress");
assert.equal(statusFor(0, "todo"), "todo");
assert.equal(progressFor("done", 0), 100);
assert.equal(progressFor("in_progress", 100), 75);
assert.equal(progressFor("todo", 100), 0);

const cols = [{ id: "n", type: "number" }, { id: "t", type: "text" }, { id: "c", type: "checkbox" }];
const rows = [{ values: { n: 10, t: "beta" } }, { values: { t: "Alpha", c: true, gone: "beta" } }, { values: { n: 9, t: "", c: false } }];
const by = (query, sort) => arrangeRows(rows, cols, query, sort).map((r) => rows.indexOf(r));
assert.deepEqual(by("", null), [0, 1, 2]);
assert.deepEqual(by("BET", null), [0]); // values of deleted columns do not match
assert.deepEqual(by("", { id: "n", desc: false }), [2, 0, 1]);
assert.deepEqual(by("", { id: "n", desc: true }), [0, 2, 1]);
assert.deepEqual(by("", { id: "t", desc: false }), [1, 0, 2]);
assert.deepEqual(by("", { id: "c", desc: false }), [0, 2, 1]);
assert.deepEqual(by("", { id: "deleted", desc: false }), [0, 1, 2]);

// Home: today's work first whatever its priority, then tomorrow and the important, then the rest
const work = { late: [-2, "low"], today: [0, "low"], todayUrgent: [0, "urgent"], tomorrow: [1, "medium"], urgentSomeday: [null, "urgent"], highNextWeek: [7, "high"], in3: [3, "medium"], in3low: [3, "low"], someday: [null, "medium"], somedayLow: [null, "low"] };
const names = Object.keys(work);
const sorted = [...names].reverse().sort((a, b) => workOrder(...[a, b].map((n) => ({ days: work[n][0], priority: work[n][1] }))));
assert.deepEqual(sorted, ["late", "todayUrgent", "today", "tomorrow", "highNextWeek", "urgentSomeday", "in3", "in3low", "someday", "somedayLow"]);

// the board: one blocked person blocks a task, and it is done only when everyone is
assert.deepEqual([[], ["todo", "todo"], ["todo", "done"], ["done", "blocked"], ["in_progress"], ["done", "done"]].map(columnOf), ["todo", "todo", "in_progress", "blocked", "in_progress", "done"]);

// lists: open before finished, then the soonest, and no date last
const listed = [["done", true, "2026-01-01"], ["later", false, "2026-03-01"], ["no date", false, null], ["soon", false, "2026-02-01"]].map(([id, finished, due_date]) => ({ id, finished, due_date }));
assert.deepEqual([...listed].sort(soonestFirst).map((t) => t.id), ["soon", "later", "no date", "done"]);
assert.match(currentTasks(), /^finished\.is\.false,worked_at\.gte\.\d{4}-\d\d-\d\d$/);
assert.deepEqual(facesOf([{ id: "t", task_assignees: [{ user_id: "u", progress: 40, profiles: null }] }]).get("t"), [{ id: "u", name: "?", url: null, progress: 40 }]); // someone who left

// editing a task: Ben was added by a teammate after the form was opened, so he is in neither list and stays
assert.deepEqual(assigneeChanges(["ann", "cat"], ["ann", "dev"]), { add: ["dev"], drop: ["cat"] });
assert.deepEqual(assigneeChanges(["ann"], ["ann"]), { add: [], drop: [] });

// the calendar: whole weeks from Monday, every day of the month once
for (let m = "2023-11"; m < "2029-01"; m = addMonths(m, 1)) {
  const days = monthDays(m);
  const [y, n] = m.split("-").map(Number);
  assert.equal(days.length % 7, 0);
  assert.equal(new Date(days[0]).getUTCDay(), 1);
  assert.equal(days.filter((d) => d.startsWith(m)).length, new Date(Date.UTC(y, n, 0)).getUTCDate());
  assert.ok(days[6] >= m + "-01" && days.at(-7).startsWith(m), m);
  assert.equal(new Set(days).size, days.length);
}
assert.equal(addMonths("2026-12", 1), "2027-01");
assert.equal(addMonths("2026-01", -1), "2025-12");

assert.deepEqual(["K MEERA 21ABC1234", "Asha Rao", "R. K. Narayan", "DJ", "V", "", null, "தமிழ் செல்வன்", "ann-marie lee", "21ABC1 RAVI"].map(firstName), ["Meera", "Asha", "Narayan", "DJ", "V", "there", "there", "தமிழ்", "ann-marie", "Ravi"]);
console.log("rules ok");
