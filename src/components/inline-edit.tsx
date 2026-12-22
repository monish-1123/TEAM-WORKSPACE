"use client";

import { useRef, useState } from "react";

// Click-to-edit text. Enter or blur saves, Escape cancels.
export function InlineEdit({ value, onSave, className = "", ariaLabel }: { value: string; onSave: (v: string) => void | Promise<void>; className?: string; ariaLabel: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  const commit = () => { setEditing(false); if (draft.trim() && draft !== value) void onSave(draft.trim()); else setDraft(value); };
  if (!editing) {
    return (
      <button type="button" aria-label={`${ariaLabel}: ${value}. Edit`} onClick={() => { setDraft(value); setEditing(true); setTimeout(() => ref.current?.select(), 0); }}
        className={`-mx-1.5 rounded-md px-1.5 py-0.5 text-left transition-colors hover:bg-accent ${className}`}>
        {value}
      </button>
    );
  }
  return (
    <input ref={ref} autoFocus value={draft} aria-label={ariaLabel} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setDraft(value); setEditing(false); } }}
      className={`-mx-1.5 w-full rounded-md border border-ring bg-surface-sunken px-1.5 py-0.5 outline-none ${className}`} />
  );
}
