"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormMessage } from "@/components/form-message";
import { MentionBox } from "@/components/mention-box";
import { RelativeTime } from "@/components/relative-time";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { pieces, toSaved, type Person } from "@/lib/mentions";
import type { ActionResult } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { addChecklistItem, addComment, deleteChecklistItem, deleteComment, setChecklistItem } from "../actions";

export type ChecklistItem = { id: string; text: string; done: boolean };
export type Comment = { id: string; body: string; author_id: string | null; created_at: string; profiles: { full_name: string; avatar_url: string | null } | null };

const offline = () => ({ ok: false as const, error: "Couldn't save. Check your connection." });
const field = "rounded-lg border border-line bg-surface px-3 text-sm";

function RemoveButton({ label, title, onRemove }: { label: string; title: string; onRemove: () => Promise<ActionResult> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} onClick={() => setOpen(true)} className="rounded-md p-1.5 text-ink-3 transition-colors hover:bg-sunken hover:text-ink pointer-coarse:p-3"><X className="size-3.5" aria-hidden /></button>
      <ConfirmDialog open={open} onOpenChange={setOpen} title={title} description="This cannot be undone." onConfirm={async () => { const r = await onRemove().catch(offline); if (!r.ok) toast.error(r.error); }} />
    </>
  );
}

function Item({ item, canWrite }: { item: ChecklistItem; canWrite: boolean }) {
  const [, start] = useTransition();
  const [done, setDone] = useOptimistic(item.done);
  return (
    <li className="flex items-center gap-2 px-2 py-1.5">
      <label className="flex min-w-0 flex-1 items-center gap-3 py-1 text-sm">
        <input type="checkbox" checked={done} disabled={!canWrite} className="size-4 shrink-0 accent-[var(--primary)]"
          onChange={(e) => { const on = e.target.checked; start(async () => { setDone(on); const r = await setChecklistItem(item.id, on).catch(offline); if (!r.ok) toast.error(r.error); }); }} />
        <span className={`min-w-0 break-words ${done ? "text-ink-3 line-through" : ""}`}>{item.text}</span>
      </label>
      {canWrite && <RemoveButton label={`Remove "${item.text}"`} title="Remove this checklist item?" onRemove={() => deleteChecklistItem(item.id)} />}
    </li>
  );
}

export function Checklist({ taskId, items, canWrite }: { taskId: string; items: ChecklistItem[]; canWrite: boolean }) {
  const { state, form } = useFormAction(addChecklistItem, true);
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Checklist{items.length > 0 && <span className="ml-2 font-mono text-xs text-ink-3">{items.filter((i) => i.done).length}/{items.length}</span>}</h2>
      {items.length > 0 ? <ul className="divide-y divide-line border-y border-line">{items.map((i) => <Item key={i.id} item={i} canWrite={canWrite} />)}</ul> : !canWrite && <p className="text-sm text-ink-2">No checklist.</p>}
      {canWrite && (
        <form {...form} className="space-y-2">
          <input type="hidden" name="task_id" value={taskId} />
          <div className="flex gap-2">
            <input name="text" required maxLength={300} placeholder="Add an item" aria-label="New checklist item" className={`${field} h-8 min-w-0 flex-1`} />
            <SubmitButton className={btnQuiet}>Add</SubmitButton>
          </div>
          <FormMessage state={state?.ok ? null : state} />
        </form>
      )}
    </section>
  );
}

/** `people` are the ones who can be mentioned; none in a personal space. */
export function Comments({ taskId, comments, people, me, isAdmin, canComment }: { taskId: string; comments: Comment[]; people: Person[]; me: string; isAdmin: boolean; canComment: boolean }) {
  const picked = useRef(new Map<string, string>());
  const { state, form } = useFormAction(async (prev, data) => {
    data.set("body", toSaved(String(data.get("body")), people, picked.current));
    return addComment(prev, data);
  }, true);
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">Comments</h2>
      {comments.length > 0 ? (
        <ul className="divide-y divide-line border-y border-line">
          {comments.map((c) => (
            <li key={c.id} className="flex items-start gap-3 px-2 py-3">
              <Avatar name={c.profiles?.full_name ?? "?"} url={c.profiles?.avatar_url ?? null} size={24} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-medium">{c.profiles?.full_name || "Someone"}</span><RelativeTime iso={c.created_at} /></p>
                <p className="mt-1 whitespace-pre-wrap break-words">{pieces(c.body).map((x, i) => typeof x === "string" ? x : <span key={i} className="font-medium text-link">@{x.name}</span>)}</p>
              </div>
              {(isAdmin || c.author_id === me) && <RemoveButton label="Delete comment" title="Delete this comment?" onRemove={() => deleteComment(c.id)} />}
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-ink-2">No comments yet.</p>}
      {canComment && (
        <form {...form} className="space-y-2">
          <input type="hidden" name="task_id" value={taskId} />
          <MentionBox people={people} onPick={(p) => picked.current.set(p.name, p.id)} name="body" required maxLength={5000} rows={2} placeholder={people.length ? "Write a comment. Type @ to mention someone." : "Write a comment"} aria-label="Comment" className={`${field} block w-full py-2`} />
          <SubmitButton className={btnQuiet}>Comment</SubmitButton>
          <FormMessage state={state?.ok ? null : state} />
        </form>
      )}
    </section>
  );
}
