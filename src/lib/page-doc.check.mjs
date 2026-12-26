// run: node src/lib/page-doc.check.mjs
import assert from "node:assert/strict";
import { renderToHTMLString } from "@tiptap/static-renderer/pm/html-string";
import { extensions, fileHref, fileType } from "./page-doc.ts";
import { checkDoc, fromMarkdown, pack, unpack } from "./page-store.ts";
import * as templates from "./templates/index.ts";

const p = (...content) => ({ type: "paragraph", content });
const doc = (...content) => ({ type: "doc", content });
const t = (text, ...marks) => ({ type: "text", text, ...(marks.length ? { marks } : {}) });
const words = (s) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).sort().join(" ");
const textOf = (n) => n.text ?? (n.content ?? []).map(textOf).join(" ");

// old Markdown pages keep every word, and converting there and back changes nothing
const blocks = ["## Heading\n\n#### Small", "- a\n- b\n  - c", "x\n\n- [ ] todo\n- [ ] ", "| A | B |\n| --- | --- |\n| c | **d** |\n| | |", "```chart\nJan: 4\nFeb: 7\n```", "> Quote", "```\ncode <b>\n```", "a\n\n---\n\nb", "**b** *i* ~~s~~ `c`", "one\r\ntwo", "List<String> <b>x</b> 1 < 2 & 3", ""];
const pages = Object.values(templates).flat().flatMap((x) => x?.pages ?? []).map((x) => x.content);
assert.ok(pages.length > 5);
for (const md of [...pages, ...blocks]) {
  const d = fromMarkdown(md);
  assert.equal(words(textOf(d)), words(md.replace(/^```chart/gm, "```").replace(/^- \[x\]/gm, "")), md);
  assert.deepEqual(fromMarkdown(pack(d).content), d, md);
}

// an image keeps its address, as a link; the same text inside code is not touched
assert.equal(pack(fromMarkdown("see ![cat](https://x.com/a.png)\n\n![](https://x.com/b.png)\n\n`![c](d)`")).content, "see [cat](https://x.com/a.png)\n\n[image](https://x.com/b.png)\n\n`![c](d)`");

// colours, highlights and sizes are saved, and their text is in the Markdown copy
const styled = doc(p(t("red", { type: "color", attrs: { value: "red" } }), t(" big", { type: "highlight", attrs: { value: "yellow" } }, { type: "size", attrs: { value: "huge" } })));
const saved = pack(styled);
assert.equal(saved.content, "red big");
assert.deepEqual(unpack(saved), styled);

// text changed by something that does not know the document: the text wins
assert.equal(unpack({ ...saved, content: "edited elsewhere" }), null);
assert.equal(unpack({ content: "old page", content_json: null }), null);

// anything a page may not contain is refused
for (const bad of [null, "x", {}, { type: "paragraph" }, doc({ type: "script" }), doc(t("loose")), doc(p(t("x", { type: "color", attrs: { value: "red;position:fixed" } }))), doc(p(t("x", { type: "onclick" })))]) assert.throws(() => checkDoc(bad), JSON.stringify(bad));
assert.equal(unpack({ content: saved.content, content_json: { ...saved.content_json, doc: doc({ type: "script" }) } }), null);

// links cannot run code
const link = (href) => renderToHTMLString({ extensions, content: checkDoc(doc(p(t("x", { type: "link", attrs: { href } })))) });
assert.match(link("https://example.com"), /href="https:\/\/example\.com"/);
for (const href of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "vbscript:x"]) assert.doesNotMatch(link(href), /script:|data:/i, href);
assert.match(renderToHTMLString({ extensions, content: doc(p(t("<img src=x onerror=alert(1)>"))) }), /&lt;img/);

// no attribute can carry a class or a style of its own
const evil = "a fixed inset-0;position:fixed";
const cell = (type, attrs, ...content) => ({ type, attrs, content });
const html = renderToHTMLString({ extensions, content: checkDoc(doc(
  p(t("x", { type: "link", attrs: { href: "https://e.com", class: evil, target: evil, rel: evil, title: evil } })),
  { type: "codeBlock", attrs: { language: evil }, content: [t("x")] },
  cell("orderedList", { start: 1, type: evil }, cell("listItem", {}, p(t("x")))),
  cell("table", {}, cell("tableRow", {}, cell("tableCell", { align: evil, colwidth: [evil] }, p(t("x"))))),
)) });
assert.doesNotMatch(html, /fixed|inset/);
assert.match(html, /rel="noopener noreferrer"/);

// a list inside a table cell keeps its words in the Markdown copy, which has no such thing
const listInCell = doc(cell("table", {}, cell("tableRow", {}, cell("tableHeader", {}, p(t("h")))), cell("tableRow", {}, cell("tableCell", {}, cell("bulletList", {}, cell("listItem", {}, p(t("one"))), cell("listItem", {}, p(t("two"))))))));
assert.equal(words(pack(listInCell).content.replaceAll("<br>", " ")), "h one two");
assert.deepEqual(unpack(pack(listInCell)), checkDoc(listInCell));

// an attached file keeps its name, and is a working link in the Markdown copy
const U = "3f2b1c4d-0000-4000-8000-00000000000a", V = "3f2b1c4d-0000-4000-8000-00000000000b";
const file = (attrs) => ({ type: "file", attrs: { page: U, id: V, name: "a.docx", size: 5, ...attrs } });
for (const name of ["Report.docx", "Q1 (final) [v2]_*new*.XLSX", "R\u00e9sum\u00e9 & \u0baa\u0b9f\u0bcd\u0b9f\u0bbf\u0baf\u0bb2\u0bcd #3 100%.pdf", "a <b> `c` \\ | !.csv"]) {
  const d = doc(p(t("before")), file({ name }), p(t("after")));
  const packed = pack(d);
  assert.deepEqual(unpack(packed), d, name);
  const [before, link, after] = fromMarkdown(packed.content).content;
  assert.deepEqual([before, after], [d.content[0], d.content[2]], name);
  assert.equal(textOf(link), name);
  const url = new URL(link.content[0].marks[0].attrs.href, "https://app.test");
  assert.equal(url.pathname, `/api/files/${U}/${V}`);
  assert.equal(url.searchParams.get("name"), name);
}
for (const bad of [{ page: "../x" }, { id: "../y" }, { id: null }, { name: "" }, { name: "run.exe" }, { name: "macro.docm" }, { name: "\ud800.pdf" }, { name: `${"a".repeat(260)}.pdf` }, { name: { x: 1 } }, { size: -1 }, { size: "5" }]) assert.throws(() => checkDoc(doc(file(bad))), JSON.stringify(bad));
assert.equal(fileType("photo.png"), undefined);
assert.equal(fileType("constructor.constructor"), undefined);
assert.match(fileHref({ page: U, id: V, name: "a.pdf" }), /^\/api\/files\//);

console.log("page-doc ok");
