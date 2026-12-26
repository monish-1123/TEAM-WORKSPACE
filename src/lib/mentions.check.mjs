// run: node src/lib/mentions.check.mjs
import assert from "node:assert/strict";
import { pieces, toSaved, typing } from "./mentions.ts";

const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const people = [{ id: id(1), name: "Ann" }, { id: id(2), name: "Ann Lee" }, { id: id(3), name: "V KUMAR 25X (CSE)" }, { id: id(4), name: "தமிழ்" }];

assert.deepEqual(typing("hi @an", 6), { from: 3, query: "an" });
assert.deepEqual(typing("@", 1), { from: 0, query: "" });
assert.deepEqual(typing("(@v kum", 7), { from: 1, query: "v kum" });
assert.equal(typing("mail me at a@b.com", 18), null);
assert.equal(typing("@ann\nnext line", 14), null);
assert.deepEqual(typing("@ann and @le", 12), { from: 9, query: "le" });

// the longest name wins, a longer word is not a name, and every name comes back when shown
const said = "@Ann Lee and @Ann, not @Annabel or x@Ann. @V KUMAR 25X (CSE)! @தமிழ்";
const saved = toSaved(said, people);
assert.equal(saved, `@[Ann Lee](${id(2)}) and @[Ann](${id(1)}), not @Annabel or x@Ann. @[V KUMAR 25X (CSE)](${id(3)})! @[தமிழ்](${id(4)})`);
assert.equal(pieces(saved).map((p) => (typeof p === "string" ? p : `@${p.name}`)).join(""), said);
assert.deepEqual(pieces(saved).filter((p) => typeof p !== "string").map((p) => p.name), ["Ann Lee", "Ann", "V KUMAR 25X (CSE)", "தமிழ்"]);
assert.equal(toSaved("@Ann", people, new Map([["Ann", id(9)]])), `@[Ann](${id(9)})`); // two people called Ann
assert.equal(toSaved("@Ann", []), "@Ann");
assert.deepEqual(pieces("plain"), ["plain"]);
assert.deepEqual(pieces("@[x](javascript:alert(1))"), ["@[x](javascript:alert(1))"]);
console.log("mentions ok");
