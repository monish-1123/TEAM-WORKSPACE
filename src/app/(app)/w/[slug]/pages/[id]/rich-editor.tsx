"use client";

import { CodeBlock } from "@tiptap/extension-code-block";
import { EditorContent, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type Editor, type EditorOptions, type NodeViewProps } from "@tiptap/react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { BarChart } from "@/components/bar-chart";
import { FormMessage } from "@/components/form-message";
import { FileCard } from "@/components/file-card";
import { docClass } from "@/components/markdown";
import { StickyBar } from "@/components/sticky-bar";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { parseChart } from "@/lib/chart";
import { extensions, FileBlock, MAX_PAGE_BYTES, TOO_LONG, type JSONContent, type PageFile } from "@/lib/page-doc";
import { useFormAction } from "@/lib/use-form-action";
import { savePage } from "../actions";
import { addCard, hideOnLeave, SelectionMenu, TopBar } from "./editor-menus";
import { filesIn, uploadFile } from "./upload-file";

// a chart is a code block marked "chart"; here it is drawn under its own lines
function CodeView({ node }: NodeViewProps) {
  return (
    <NodeViewWrapper className="space-y-2">
      <pre><NodeViewContent<"code"> as="code" className="block" /></pre>
      {node.attrs.language === "chart" && <div contentEditable={false}><BarChart data={parseChart(node.textContent)} /></div>}
    </NodeViewWrapper>
  );
}
// in the editor a press selects the card, so that Backspace can remove it; only its arrow downloads the file
function FileView({ node, selected }: NodeViewProps) {
  return <NodeViewWrapper role="group" aria-label={`Attached file ${node.attrs.name}`} className={`w-full max-w-md rounded-lg ${selected ? "ring-2 ring-ring" : ""}`}><FileCard file={node.attrs as PageFile} editing /></NodeViewWrapper>;
}
const editorExtensions = extensions.map((e) => (
  e.name === "codeBlock" ? CodeBlock.extend({ addNodeView: () => ReactNodeViewRenderer(CodeView) })
  : e.name === "file" ? FileBlock.extend({ addNodeView: () => ReactNodeViewRenderer(FileView) })
  : e));

const editorProps: EditorOptions["editorProps"] = {
  attributes: { class: `${docClass} min-h-80 overflow-x-auto rounded-lg border border-line bg-surface p-4 outline-none focus:border-ring`, "aria-label": "Content" },
  handleKeyDown: (view, e) => {
    if (!e.altKey || e.key !== "F10") return false;
    // Tab belongs to lists and tables in here, so this is the way to the buttons by keyboard; Escape comes back
    view.dom.parentElement?.querySelector<HTMLElement>("[role=toolbar] button")?.focus();
    return true;
  },
};

// `viewHref` is where the page's Done button goes; that button sits in the page header and submits this form by its id.
// `version` changes whenever the page was saved, here or by someone else.
export function RichEditor({ id, title, doc, version, viewHref }: { id: string; title: string; doc: JSONContent; version: string; viewHref: string }) {
  const router = useRouter();
  const [name, setName] = useState(title);
  const [savedName, setSavedName] = useState(title);
  const [seen, setSeen] = useState(version);
  const [base, setBase] = useState({ version, title, doc }); // the saved page this text started from
  const [conflict, setConflict] = useState(false);
  const [draft, setDraft] = useState(doc);
  const [changed, setChanged] = useState(false);
  const dirty = changed || name !== savedName;
  const [uploads, setUploads] = useState(0);
  const current = useRef<Editor | null>(null);

  const editor = useEditor({
    extensions: editorExtensions, content: draft, immediatelyRender: false, editorProps,
    // the editor adds an empty last line by itself; only the person's own changes count
    onUpdate: ({ transaction }) => { if (transaction.docChanged) setChanged(true); },
  });
  // leaving the page destroys the editor but keeps this component, so hand the text to the next editor
  useEffect(() => {
    current.current = editor;
    return () => { current.current = null; if (editor) setDraft(editor.getJSON()); };
  }, [editor]);

  const addFiles = async (files: File[]) => {
    setUploads((n) => n + files.length);
    for (const file of files) {
      const note = toast.loading(`Adding ${file.name}…`);
      try {
        const block = { type: "file", attrs: await uploadFile(id, file) };
        if (current.current) addCard(current.current, block);
        else { setDraft((d) => ({ ...d, content: [...(d.content ?? []), block] })); setChanged(true); } // the person went to another page meanwhile
        toast.success(`Added ${file.name}`, { id: note }); // the cursor, and so the card, may be out of view
      } catch (e) {
        toast.error((e as Error).message, { id: note });
      }
      setUploads((n) => n - 1);
    }
  };
  // caught before the editor sees it
  const takeFiles = (e: React.SyntheticEvent, data: DataTransfer) => {
    const files = filesIn(data);
    if (!files.length) return false;
    e.preventDefault();
    e.stopPropagation();
    addFiles(files);
    return true;
  };

  const { state, pending, form } = useFormAction(async (prev, data) => {
    if (uploads) return { ok: false, error: "A file is still being added. Save again when its card is on the page." };
    if (dirty) { // saving unchanged text could undo a teammate's edit
      if (!editor) return { ok: false, error: "The page is still opening. Try again in a moment." };
      const sent = editor.state.doc;
      const json = JSON.stringify(sent);
      if (new Blob([json]).size > MAX_PAGE_BYTES) return { ok: false, error: TOO_LONG };
      data.set("doc", json);
      data.set("version", base.version);
      const r = await savePage(prev, data);
      if (r.conflict) { setConflict(true); router.refresh(); } // fetches theirs, for the choice below
      if (!r.ok) return r;
      setBase({ ...base, version: r.version! });
      setConflict(false);
      setSavedName(name);
      setChanged(!editor.state.doc.eq(sent)); // typed while saving
    }
    if (data.has("done")) router.push(viewHref);
    return { ok: true };
  });

  // the saved page changed; while saving, wait: it may be this very text coming back
  if (seen !== version && !pending) {
    setSeen(version);
    const mine = version === base.version; // my own save coming back
    const same = title === base.title && JSON.stringify(doc) === JSON.stringify(base.doc); // only its sharing changed
    if (mine || same || !dirty) setBase({ version, title, doc });
    if (!mine && !same && !dirty) { setSavedName(title); setName(title); }
    if (!mine && !same && dirty) setConflict(true);
  }
  const adopt = useEffectEvent(() => {
    if (!editor || editor.isDestroyed || dirty || conflict) return;
    if (!editor.schema.nodeFromJSON(doc).eq(editor.state.doc)) editor.commands.setContent(doc, { emitUpdate: false });
  });
  useEffect(() => { adopt(); }, [editor, version, conflict]);
  const takeTheirs = () => { setBase({ version, title, doc }); setSavedName(title); setName(title); setChanged(false); setConflict(false); };

  useEffect(() => {
    if (!dirty && !uploads) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploads]);

  return (
    <form id="page-editor" {...form}>
      <input type="hidden" name="id" value={id} />
      <input name="title" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} aria-label="Title" className="h-8 w-full rounded-lg border border-line bg-surface px-3 text-lg font-medium" />
      {editor && <TopBar editor={editor} onFiles={addFiles} />}
      <EditorContent
        editor={editor} className="relative min-h-80"
        onBlur={(e) => editor && hideOnLeave(editor, e)}
        onPasteCapture={(e) => takeFiles(e, e.clipboardData)}
        onDropCapture={(e) => {
          const at = editor?.view.posAtCoords({ left: e.clientX, top: e.clientY });
          if (takeFiles(e, e.dataTransfer) && at) editor?.commands.focus(at.pos);
        }}
      />
      {editor && <SelectionMenu editor={editor} />}
      <StickyBar>
        {conflict ? (
          <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <p><span className="font-medium">Someone else saved this page while you were writing.</span> <span className="text-ink-2">Your text is still here, but it is not saved.</span></p>
            <button type="submit" name="force" value="1" disabled={pending} className={btnQuiet}>Save mine, keep theirs in the history</button>
            <button type="button" onClick={takeTheirs} disabled={pending} className={btnQuiet}>Open theirs and drop mine</button>
          </div>
        ) : <><SubmitButton>Save</SubmitButton><FormMessage state={state} /></>}
      </StickyBar>
    </form>
  );
}
