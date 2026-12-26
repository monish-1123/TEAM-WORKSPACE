import { Mark, Node, type JSONContent } from "@tiptap/core";
import { CodeBlock } from "@tiptap/extension-code-block";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";

export const COLORS = ["grey", "blue", "brown", "yellow", "red", "purple", "green", "orange"] as const;
export const SIZES = ["small", "large", "huge"] as const;

export const MAX_PAGE_BYTES = 900_000; // Next refuses a request over 1 MB, without a message people can use
export const TOO_LONG = "This page is too long to save. Move part of it to a new page.";

// A mark that stores only a name from `names`; globals.css decides how it looks, so no page can carry its own CSS.
const named = (name: string, names: readonly string[]) => Mark.create({
  name,
  addAttributes: () => ({
    value: {
      default: names[0],
      parseHTML: (el) => el.getAttribute(`data-${name}`),
      renderHTML: (a) => ({ [`data-${name}`]: a.value }),
      validate: (v: unknown) => { if (!names.includes(v as string)) throw new RangeError(`Unknown ${name}`); },
    },
  }),
  parseHTML: () => names.map((n) => ({ tag: `span[data-${name}="${n}"]` })),
  renderHTML: ({ HTMLAttributes }) => ["span", HTMLAttributes, 0],
});

/* ---------- Attached files ---------- */

// What can be attached, by the end of the name: browsers disagree on the type (a .csv can arrive as Excel, or as nothing).
// Supabase checks the same types and size, see supabase/migrations/0006_page_files.sql.
const FILE_TYPES = new Map(Object.entries({
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel",
  csv: "text/csv", pdf: "application/pdf",
}));
export const MAX_FILE_BYTES = 10_000_000;
export const FILE_ENDINGS = [...FILE_TYPES.keys()].map((e) => `.${e}`).join(",");
export const fileType = (name: string) => FILE_TYPES.get(/\.(\w+)$/.exec(name)?.[1].toLowerCase() ?? "");

export const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
export type PageFile = { page: string; id: string; name: string; size: number };
// "(" and ")" would end the link in the Markdown copy
export const fileHref = (f: PageFile) => `/api/files/${f.page}/${f.id}?name=${encodeURIComponent(f.name).replace(/[()]/g, (c) => (c === "(" ? "%28" : "%29"))}`;

const data = (key: keyof PageFile, validate: (v: unknown) => boolean, read = (v: string | null): unknown => v) => ({
  default: null,
  parseHTML: (el: HTMLElement) => read(el.getAttribute(`data-${key}`)),
  renderHTML: (a: Record<string, unknown>) => ({ [`data-${key}`]: a[key] }),
  validate: (v: unknown) => { if (!validate(v)) throw new RangeError(`Bad file ${key}`); },
});
const isUuid = (v: unknown) => typeof v === "string" && UUID.test(v);

// A file in the page-files bucket. It keeps its page's id, so a card copied to another page still follows the first page's access.
export const FileBlock = Node.create({
  name: "file", group: "block", atom: true,
  addAttributes: () => ({
    page: data("page", isUuid),
    id: data("id", isUuid),
    name: data("name", (v) => typeof v === "string" && v.length <= 255 && v.isWellFormed() && !!fileType(v)),
    size: data("size", (v) => Number.isSafeInteger(v) && (v as number) >= 0, Number),
  }),
  parseHTML: () => [{ tag: "div[data-id][data-page]" }],
  renderHTML: ({ node, HTMLAttributes }) => ["div", HTMLAttributes, node.attrs.name],
  renderMarkdown: ({ attrs }) => `[${attrs!.name.replace(/[\\`*_~[\]<>&!|]/g, "\\$&")}](${fileHref(attrs as PageFile)})`,
});

/** Everything a page may contain. The editor, the page view and the check before saving all use this list. */
export const extensions = [
  CodeBlock,
  StarterKit.configure({ codeBlock: false, link: { openOnClick: false, HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" } } }),
  TaskList, TaskItem.configure({ nested: true }), TableKit, FileBlock,
  named("color", COLORS), named("highlight", COLORS), named("size", SIZES),
];

export type { JSONContent };
