// run: node src/lib/rules.check.mjs
import assert from "node:assert/strict";
import { progressFor, statusFor } from "./progress.ts";
import { arrangeRows } from "./table-rows.ts";
import { workOrder } from "./work-order.ts";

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
console.log("rules ok");
