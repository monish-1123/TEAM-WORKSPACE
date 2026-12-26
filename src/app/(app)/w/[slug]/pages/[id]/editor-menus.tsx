"use client";

import { Selection } from "@tiptap/pm/state";
import { isInTable, selectedRect } from "@tiptap/pm/tables";
import { useEditorState, type ChainedCommands, type Editor } from "@tiptap/react";
import { BubbleMenu, type BubbleMenuProps } from "@tiptap/react/menus";
import { Baseline, Bold, ChevronDown, Highlighter, Italic, Link, List, ListChecks, ListOrdered, Plus, RemoveFormatting, Strikethrough, Trash2, Underline, Undo2 } from "lucide-react";
import { useRef, useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { COLORS, FILE_ENDINGS, SIZES, type JSONContent } from "@/lib/page-doc";
import { cn } from "@/lib/utils";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// A press must not take the cursor out of the text: the selection would be lost, and a phone would close its keyboard.
function Btn({ label, on, className, ...props }: { label: string; on?: boolean } & React.ComponentProps<"button">) {
  return <button type="button" aria-label={label} title={label} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} className={cn("flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-sm hover:bg-accent disabled:pointer-events-none disabled:opacity-40", on && "bg-accent text-link", className)} {...props} />;
}

/* ---------- Add block, table buttons and Undo: the bar above the text ---------- */

const line: JSONContent = { type: "paragraph" };
const list = (type: string, item: string): JSONContent => ({ type, content: [{ type: item, content: [line] }] });
const table = (cols: number, rows: number): JSONContent => ({
  type: "table",
  content: Array.from({ length: rows }, (_, r) => ({ type: "tableRow", content: Array.from({ length: cols }, () => ({ type: r ? "tableCell" : "tableHeader", content: [line] })) })),
});
const BLOCKS: [string, JSONContent][] = [
  ["Heading", { type: "heading", attrs: { level: 2 } }],
  ["Bulleted list", list("bulletList", "listItem")],
  ["Numbered list", list("orderedList", "listItem")],
  ["To-do list", list("taskList", "taskItem")],
  ["Chart", { type: "codeBlock", attrs: { language: "chart" }, content: [{ type: "text", text: "Jan: 4\nFeb: 7\nMar: 5" }] }],
  ["Quote", { type: "blockquote", content: [line] }],
  ["Code", { type: "codeBlock" }],
  ["Divider", { type: "horizontalRule" }],
];

/** Puts a block under the one the cursor is in, or in place of it when that is an empty line, with the cursor inside. */
function addBlock(editor: Editor, block: JSONContent) {
  const { $to, to } = editor.state.selection;
  const emptyLine = $to.depth === 1 && $to.parent.type.name === "paragraph" && !$to.parent.content.size;
  const end = $to.depth ? $to.after(1) : to;
  const start = emptyLine ? $to.before(1) : end;
  // a divider at the end needs a line after it, and the cursor always goes into text: typing would replace a selected divider or file
  const divider = block.type === "horizontalRule" && !editor.state.doc.nodeAt(end);
  editor.chain().insertContentAt({ from: start, to: end }, divider ? [block, line] : block)
    .command(({ tr }) => { const at = tr.doc.resolve(start + 1); tr.setSelection(Selection.findFrom(at, 1, true) ?? Selection.near(at)); return true; })
    .scrollIntoView().run();
}

/** Puts a file's card under the block the cursor is in, or above it when that is an empty line. The cursor stays: the person may be typing while the file uploads. */
export function addCard(editor: Editor, card: JSONContent) {
  const { doc, selection: { $to, to } } = editor.state;
  const emptyLine = $to.depth === 1 && $to.parent.type.name === "paragraph" && !$to.parent.content.size;
  let at = emptyLine ? $to.before(1) : $to.depth ? $to.after(1) : to;
  // under the cards already there, so that several files keep their order
  if (!emptyLine) for (let next = doc.nodeAt(at); next?.type.name === "file"; next = doc.nodeAt(at)) at += next.nodeSize;
  editor.commands.insertContentAt(at, card, { updateSelection: false });
}

const COLS = 8, ROWS = 6;

function SizeGrid({ onPick }: { onPick: (cols: number, rows: number) => void }) {
  const [[cols, rows], setSize] = useState([1, 1]);
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
    const cells = [...e.currentTarget.children] as HTMLElement[];
    const at = cells.indexOf(document.activeElement as HTMLElement);
    if (!step || at < 0 || (e.key === "ArrowLeft" && at % COLS === 0)) return; // left of the first column closes the grid
    e.preventDefault();
    e.stopPropagation();
    if (e.key !== "ArrowRight" || at % COLS < COLS - 1) cells[at + step]?.focus();
  };
  return (
    <>
      <div className="grid grid-cols-8 gap-1 p-1" onKeyDownCapture={move}>
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const c = (i % COLS) + 1, r = Math.floor(i / COLS) + 1;
          return <DropdownMenuItem key={i} aria-label={`${c} columns by ${r} rows`} onFocus={() => setSize([c, r])} onMouseEnter={() => setSize([c, r])} onClick={() => onPick(c, r)} className={`size-7 rounded-sm border p-0 md:size-6 ${c <= cols && r <= rows ? "border-link bg-selected focus:bg-selected" : "border-border-strong"}`} />;
        })}
      </div>
      <p className="pb-1 text-center text-xs text-muted-foreground" aria-hidden>{cols} × {rows}</p>
    </>
  );
}

// text on the button, its full name, what it does; no text means a bin
const TABLE = [
  ["Row", [["above", "Add row above", "addRowBefore"], ["below", "Add row below", "addRowAfter"], ["", "Delete row", "deleteRow"]]],
  ["Column", [["left", "Add column on the left", "addColumnBefore"], ["right", "Add column on the right", "addColumnAfter"], ["", "Delete column", "deleteColumn"]]],
  ["Table", [["header", "Header row on or off", "toggleHeaderRow"], ["", "Delete table", "deleteTable"]]],
] as const;

export function TopBar({ editor, onFiles }: { editor: Editor; onFiles: (files: File[]) => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const r = isInTable(e.state) ? selectedRect(e.state) : null;
      return { undo: e.can().undo(), table: !!r, allRows: !!r && r.bottom - r.top === r.map.height, allCols: !!r && r.right - r.left === r.map.width };
    },
  });
  const added = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  // the editor must take the focus itself: focusing its element brings back the old selection, and typing would replace that text
  const leave = () => { if (added.current) editor.view.focus(); return !added.current; };
  const add = (block: JSONContent) => { added.current = true; addBlock(editor, block); };
  return (
    <div className="sticky -top-6 z-20 flex items-center gap-2 bg-background py-2">
      <DropdownMenu onOpenChange={(open) => { if (open) added.current = false; }}>
        <DropdownMenuTrigger type="button" className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 text-sm hover:bg-accent"><Plus className="size-4" aria-hidden />Add block</DropdownMenuTrigger>
        <DropdownMenuContent className="w-44" finalFocus={leave}>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Table</DropdownMenuSubTrigger>
            <DropdownMenuSubContent finalFocus={leave}><SizeGrid onPick={(c, r) => add(table(c, r))} /></DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onClick={() => picker.current?.click()}>File</DropdownMenuItem>
          {BLOCKS.map(([label, block]) => <DropdownMenuItem key={label} onClick={() => add(block)}>{label}</DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
      {/* emptied after use, so the same file can be picked twice */}
      <input ref={picker} type="file" multiple hidden accept={FILE_ENDINGS} aria-label="Files to add" onChange={(e) => { onFiles([...e.target.files!]); e.target.value = ""; }} />
      {s.table ? (
        <div role="group" aria-label="Table" className="flex min-w-0 flex-1 items-center overflow-x-auto text-xs whitespace-nowrap [scrollbar-width:none]">
          {TABLE.map(([group, actions]) => (
            <span key={group} className="flex items-center border-l border-border px-1.5 first:border-0 first:pl-0">
              <span className="text-muted-foreground" aria-hidden>{group}</span>
              {actions.map(([text, label, command]) => (
                // the last row or column cannot go; that is what Delete table is for
                <Btn key={command} label={label} disabled={(command === "deleteRow" && s.allRows) || (command === "deleteColumn" && s.allCols)} onClick={() => editor.chain().focus()[command]().run()} className="min-w-0 px-1 text-xs">{text || <Trash2 className="size-3.5" aria-hidden />}</Btn>
              ))}
            </span>
          ))}
        </div>
      ) : <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">Select text to format it</p>}
      <Btn label="Undo" disabled={!s.undo} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="size-4" aria-hidden /></Btn>
    </div>
  );
}

/* ---------- The pop-up on selected text ---------- */

const MARKS = [["bold", "Bold", Bold], ["italic", "Italic", Italic], ["underline", "Underline", Underline], ["strike", "Strikethrough", Strikethrough]] as const;
const LISTS = [["bulletList", "Bulleted list", List, "toggleBulletList"], ["orderedList", "Numbered list", ListOrdered, "toggleOrderedList"], ["taskList", "To-do list", ListChecks, "toggleTaskList"]] as const;
const CLEARED = ["bold", "italic", "underline", "strike", "code", "color", "highlight", "size"]; // a link keeps its address

const shouldShow: BubbleMenuProps["shouldShow"] = ({ editor, element, state, from, to }) =>
  (editor.view.hasFocus() || element.contains(document.activeElement)) && !!state.doc.textBetween(from, to, " ").trim() && !editor.isActive("codeBlock");

/** Closes the pop-up once neither it nor the text has the cursor. By itself it stays open after one of its buttons was used. */
export function hideOnLeave(editor: Editor, e: React.FocusEvent) {
  if (document.hasFocus() && !editor.isDestroyed && !editor.view.dom.parentElement?.contains(e.relatedTarget)) editor.view.dispatch(editor.state.tr.setMeta("format", "hide"));
}

type Panel = "style" | "size" | "color" | "highlight" | "link";

export function SelectionMenu({ editor }: { editor: Editor }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [options] = useState<BubbleMenuProps["options"]>(() => ({ placement: "bottom", shift: { padding: 8 }, onHide: () => setPanel(null) }));
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      on: [...MARKS, ...LISTS].map(([name]) => name).filter((name) => e.isActive(name)) as string[],
      level: e.getAttributes("heading").level as number | undefined,
      size: e.getAttributes("size").value as string | undefined,
      color: e.getAttributes("color").value as string | undefined,
      highlight: e.getAttributes("highlight").value as string | undefined,
      href: e.getAttributes("link").href as string | undefined,
    }),
  });
  const run = (f: (c: ChainedCommands) => ChainedCommands) => { f(editor.chain().focus()).run(); setPanel(null); };
  const setNamed = (mark: "size" | "color" | "highlight", value: string | null) => run((c) => (value ? c.setMark(mark, { value }) : c.unsetMark(mark)));
  const opener = (name: Panel, label: string, children: React.ReactNode, on = false) => (
    <Btn label={label} on={on} aria-expanded={panel === name} onClick={() => setPanel(panel === name ? null : name)}>{children}<ChevronDown className="size-3" aria-hidden /></Btn>
  );
  return (
    <BubbleMenu editor={editor} pluginKey="format" shouldShow={shouldShow} options={options} updateDelay={100} className="z-30 w-max max-w-full">
      {/* handlers sit on this element: BubbleMenu passes its own events without key and relatedTarget */}
      <div
        role="toolbar" aria-label="Format selected text"
        onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}
        onBlur={(e) => hideOnLeave(editor, e)}
        onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setPanel(null); editor.commands.focus(); } }}
        className="rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10"
      >
        <div className="flex items-center overflow-x-auto [scrollbar-width:none]">
          {opener("style", "Text style", s.level ? `Heading ${s.level}` : "Text")}
          {opener("size", "Text size", cap(s.size ?? "normal"))}
          {MARKS.map(([name, label, Icon]) => <Btn key={name} label={label} on={s.on.includes(name)} onClick={() => run((c) => c.toggleMark(name))}><Icon className="size-4" aria-hidden /></Btn>)}
          {opener("color", "Font colour", <span data-color={s.color}><Baseline className="size-4" aria-hidden /></span>, !!s.color)}
          {opener("highlight", "Highlight", <span data-highlight={s.highlight}><Highlighter className="size-4" aria-hidden /></span>, !!s.highlight)}
          {LISTS.map(([name, label, Icon, command]) => <Btn key={name} label={label} on={s.on.includes(name)} onClick={() => run((c) => c[command]())}><Icon className="size-4" aria-hidden /></Btn>)}
          <Btn label="Link" on={!!s.href} aria-expanded={panel === "link"} onClick={() => setPanel(panel === "link" ? null : "link")}><Link className="size-4" aria-hidden /></Btn>
          <Btn label="Clear formatting" onClick={() => run((c) => CLEARED.reduce((x, mark) => x.unsetMark(mark), c))}><RemoveFormatting className="size-4" aria-hidden /></Btn>
        </div>
        {panel && (
          <div className="mt-1 flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] border-t border-border pt-1">
            {panel === "style" && <>
              <Btn label="Text" on={!s.level} onClick={() => run((c) => c.setParagraph())}>Text</Btn>
              {([1, 2, 3] as const).map((level) => <Btn key={level} label={`Heading ${level}`} on={s.level === level} onClick={() => run((c) => c.setHeading({ level }))}>Heading {level}</Btn>)}
            </>}
            {panel === "size" && [null, ...SIZES].map((v) => <Btn key={v} label={cap(v ?? "normal")} on={(s.size ?? null) === v} onClick={() => setNamed("size", v)}>{cap(v ?? "normal")}</Btn>)}
            {(panel === "color" || panel === "highlight") && [null, ...COLORS].map((v) => (
              <Btn key={v} label={v ? cap(v) : "None"} on={(s[panel] ?? null) === v} onClick={() => setNamed(panel, v)}>{v ? <span className="rounded-sm px-1.5 font-semibold" {...{ [`data-${panel}`]: v }}>A</span> : "None"}</Btn>
            ))}
            {panel === "link" && <LinkField href={s.href ?? ""} onSave={(href) => run((c) => (href ? c.extendMarkRange("link").setLink({ href }) : c.extendMarkRange("link").unsetLink()))} />}
          </div>
        )}
      </div>
    </BubbleMenu>
  );
}

function LinkField({ href, onSave }: { href: string; onSave: (href: string) => void }) {
  const [url, setUrl] = useState(href);
  const save = () => { const u = url.trim(); onSave(!u || /^([a-z][a-z\d+.-]*:|[/#])/i.test(u) ? u : `https://${u}`); };
  return (
    <>
      <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} inputMode="url" placeholder="example.com" aria-label="Link address" className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-sm" />
      <Btn label="Save link" onClick={save}>Save</Btn>
      {href && <Btn label="Remove link" onClick={() => onSave("")}>Remove</Btn>}
    </>
  );
}
