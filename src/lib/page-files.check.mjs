// run: node src/lib/page-files.check.mjs
import assert from "node:assert/strict";
import { removeOrphans, removeUnused } from "./page-files.ts";

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
// a stand-in for Supabase: `files` is { folder: [names] }, `pages` the ids that still exist
const fake = (files, pages, fail = {}) => ({
  files,
  storage: { from: () => ({
    list: async (path, { limit, offset = 0 }) => fail.list ? { data: null, error: new Error("list") } : { data: (path ? files[path] : Object.keys(files)).slice(offset, offset + limit).map((name) => ({ name })), error: null },
    remove: async (paths) => { for (const p of paths) { const [f, n] = p.split("/"); files[f] = files[f].filter((x) => x !== n); if (!files[f].length) delete files[f]; } return { data: paths, error: null }; },
  }) },
  from: () => ({ select: () => ({ in: async (_, ids) => fail.pages ? { data: null, error: new Error("pages") } : { data: ids.filter((i) => pages.includes(i)).map((i) => ({ id: i })), error: null } }) }),
});

// only the files of missing pages go, in every batch; a folder that is not a page is left alone
const many = Object.fromEntries(Array.from({ length: 250 }, (_, n) => [id(n), ["a", "b"]]));
const alive = Object.keys(many).filter((_, n) => n % 50);
const db = fake({ ...many, notes: ["x"] }, alive);
assert.deepEqual(await removeOrphans(db), { removed: 10 });
assert.deepEqual(Object.keys(db.files), [...alive, "notes"]);
assert.deepEqual(await removeOrphans(db), { removed: 0 });

// when the pages or the files can't be read, nothing is removed
for (const fail of [{ pages: true }, { list: true }]) {
  const broken = fake({ [id(1)]: ["a"] }, [], fail);
  const r = await removeOrphans(broken);
  assert.equal(r.removed, 0);
  assert.ok(r.error);
  assert.deepEqual(broken.files, { [id(1)]: ["a"] });
}
assert.deepEqual(await removeOrphans(fake({}, [])), { removed: 0 });

// files taken off their page: exactly the ones the database names, and none when it cannot say
const kept = fake({ [id(1)]: ["old", "used"] }, [id(1)]);
kept.rpc = async () => ({ data: [`${id(1)}/old`], error: null });
assert.deepEqual(await removeUnused(kept), { removed: 1 });
assert.deepEqual(kept.files, { [id(1)]: ["used"] });
kept.rpc = async () => ({ data: null, error: new Error("timeout") });
assert.equal((await removeUnused(kept)).removed, 0);
assert.deepEqual(kept.files, { [id(1)]: ["used"] });

console.log("page-files ok");
