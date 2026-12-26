import { createHash } from "node:crypto";
import { getSchema, type JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import { extensions } from "./page-doc.ts";

// Server only: with a DOM the converter reads text such as List<String> as HTML and drops it.
const markdown = new MarkdownManager({ extensions });
const schema = getSchema(extensions);
const hash = (content: string) => createHash("sha256").update(content).digest("hex");

// Attributes can end up in a class or a style, so a block keeps numbers, yes/no and one plain word, and a mark only its link or colour name.
// The name of an attached file is the one free text; it is only ever shown as text.
const plain = (v: unknown) => (typeof v === "string" ? /^[\w+#-]+/.exec(v)?.[0] : typeof v === "number" || typeof v === "boolean" ? v : undefined);
const clean = (n: JSONContent): JSONContent => ({
  type: n.type,
  text: n.text,
  attrs: n.attrs && Object.fromEntries(Object.entries(n.attrs).map(([k, v]) => [k, k === "name" ? v : plain(v)])),
  marks: n.marks?.map((m) => ({ type: m.type, attrs: { href: m.attrs?.href, value: m.attrs?.value } })),
  content: n.content?.map(clean),
});

/** Keeps only what a page may contain; throws when the document holds anything else. */
export function checkDoc(doc: unknown): JSONContent {
  const node = schema.nodeFromJSON(clean(doc as JSONContent));
  if (node.type.name !== "doc") throw new RangeError("Not a page");
  node.check();
  return JSON.parse(JSON.stringify(node)); // plain objects: React cannot send the editor's own ones to the browser
}

/** The two columns of a page: the document, and a Markdown copy of it for search, versions and older code. */
export function pack(doc: unknown) {
  const checked = checkDoc(doc);
  const content = markdown.serialize(checked);
  return { content, content_json: { doc: checked, hash: hash(content) } };
}

/** The saved document, or null when there is none, it is damaged, or `content` was changed without it. */
export function unpack(page: { content: string; content_json: unknown }): JSONContent | null {
  const saved = page.content_json as { doc?: unknown; hash?: unknown } | null;
  if (saved?.hash !== hash(page.content)) return null;
  try { return checkDoc(saved.doc); } catch { return null; }
}

/** An older Markdown page as a document. What the converter cannot handle (an empty page, for one) is kept as plain lines. */
export function fromMarkdown(content: string): JSONContent {
  // pages cannot hold images, so one becomes a link to it; code is left alone
  const text = content.replace(/\r\n/g, "\n").replace(/(```[\s\S]*?```|`[^`\n]*`)|!\[([^\]\n]*)\]\(/g, (_, code, alt) => code ?? `[${alt || "image"}](`);
  try { return checkDoc(markdown.parse(text)); } catch {
    return { type: "doc", content: text.split("\n").map((line) => ({ type: "paragraph", ...(line && { content: [{ type: "text", text: line }] }) })) };
  }
}
