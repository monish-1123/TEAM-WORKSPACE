// run: node src/lib/chart.check.mjs
import assert from "node:assert/strict";
import { countBy, parseChart } from "./chart.ts";

assert.deepEqual(parseChart("Jan: 4\nnoise\nQ1: a: -2.5 "), [{ label: "Jan", value: 4 }, { label: "Q1: a", value: -2.5 }]);
assert.deepEqual(parseChart(""), []);
assert.deepEqual(countBy([{ s: "a", n: 2 }, { s: "a", n: "" }, {}], "s", "n"), [{ label: "a", value: 2 }, { label: "Empty", value: 0 }]);
assert.deepEqual(countBy([{ d: true }, { d: true }], "d"), [{ label: "Checked", value: 2 }]);
console.log("chart ok");
