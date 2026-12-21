"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/form-message";
import { Markdown } from "@/components/markdown";
import { SubmitButton } from "@/components/submit-button";
import { savePage } from "../actions";

export function Editor({ id, title, content }: { id: string; title: string; content: string }) {
  const [state, action] = useActionState(savePage, null);
  const [text, setText] = useState(content);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const tabCls = (t: string) => `h-8 rounded-lg px-3 text-sm transition-colors ${tab === t ? "bg-sunken font-medium shadow-[inset_0_0_0_1px_var(--border)]" : "text-ink-2 hover:bg-sunken"}`;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <input name="title" defaultValue={title} required maxLength={200} aria-label="Title" className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-lg font-medium" />
      <div className="flex gap-1" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")} className={tabCls("write")}>Write</button>
        <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")} className={tabCls("preview")}>Preview</button>
      </div>
      <textarea name="content" value={text} onChange={(e) => setText(e.target.value)} rows={18} hidden={tab !== "write"} className="w-full rounded-lg border border-line bg-surface p-3 font-mono text-sm" aria-label="Content" />
      {tab === "preview" && <div className="min-h-64 rounded-lg border border-line bg-surface p-4"><Markdown>{text || "Nothing to preview"}</Markdown></div>}
      <div className="flex items-center gap-4">
        <SubmitButton>Save</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
