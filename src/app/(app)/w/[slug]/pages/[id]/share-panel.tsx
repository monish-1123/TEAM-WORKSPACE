"use client";

import { useActionState } from "react";
import { X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { useFormAction } from "@/lib/use-form-action";
import { addShare, deletePage, removeShare, setVisibility } from "../actions";
import { useState } from "react";

type Person = { id: string; full_name: string; avatar_url: string | null };
type Share = { user_id: string; can_edit: boolean };
const field = "h-8 rounded-lg border border-line bg-surface px-3 text-sm";

function RemoveShare({ pageId, userId }: { pageId: string; userId: string }) {
  const [, action] = useActionState(removeShare, null);
  return (
    <form action={action}>
      <input type="hidden" name="page_id" value={pageId} />
      <input type="hidden" name="user_id" value={userId} />
      <button aria-label="Remove share" className="rounded-md p-1.5 text-ink-3 transition-colors hover:bg-sunken hover:text-ink"><X className="size-3.5" /></button>
    </form>
  );
}

export function SharePanel({ personal, slug, pageId, visibility, inSpace, shares, people, ownerId }: {
  personal: boolean; slug: string; pageId: string; visibility: "private" | "team" | "space"; inSpace: boolean; shares: Share[]; people: Person[]; ownerId: string;
}) {
  const [vState, vAction] = useActionState(setVisibility, null);
  const { state: sState, form: sForm } = useFormAction(addShare, true);
  const [dState, dAction] = useActionState(deletePage, null);
  const [confirm, setConfirm] = useState(false);
  const byId = new Map(people.map((p) => [p.id, p]));
  const candidates = people.filter((p) => p.id !== ownerId && !shares.some((s) => s.user_id === p.id));
  return (
    <section className="space-y-5 rounded-md border border-line bg-surface p-5">
      {!personal && <>
      <h2 className="text-sm font-medium">Sharing</h2>
      <form action={vAction} className="flex items-center gap-3">
        <input type="hidden" name="id" value={pageId} />
        <input type="hidden" name="visibility" value={visibility !== "private" ? "private" : inSpace ? "space" : "team"} />
        <span className="text-sm">{visibility === "private" ? "Private" : inSpace ? "Visible to everyone who can see its space" : "Visible to the whole team"}</span>
        <SubmitButton className={btnQuiet}>{visibility !== "private" ? "Make private" : inSpace ? "Share with space" : "Share with team"}</SubmitButton>
      </form>
      <FormMessage state={vState?.ok ? null : vState} />
      <ul className="space-y-1">
        {shares.map((s) => (
          <li key={s.user_id} className="flex items-center gap-3 text-sm">
            <Avatar name={byId.get(s.user_id)?.full_name ?? "?"} url={byId.get(s.user_id)?.avatar_url ?? null} size={24} />
            <span className="min-w-0 flex-1 truncate">{byId.get(s.user_id)?.full_name ?? "Unknown"}</span>
            <span className="font-mono text-xs text-ink-3">{s.can_edit ? "can edit" : "can view"}</span>
            <RemoveShare pageId={pageId} userId={s.user_id} />
          </li>
        ))}
      </ul>
      {candidates.length > 0 && (
        <form {...sForm} className="flex flex-wrap gap-2">
          <input type="hidden" name="page_id" value={pageId} />
          <select name="user_id" required aria-label="Person" className={`${field} min-w-44 flex-1`} defaultValue="">
            <option value="" disabled>Add a person…</option>
            {candidates.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
          <select name="can_edit" aria-label="Access" className={field} defaultValue="view">
            <option value="view">View</option>
            <option value="edit">Edit</option>
          </select>
          <SubmitButton className={btnQuiet}>Share</SubmitButton>
        </form>
      )}
      <FormMessage state={sState?.ok ? null : sState} />
      <p className="text-xs text-ink-3">Admins can always see every page.</p>
      </>}
      <div className={personal ? "" : "border-t border-line pt-4"}>
        {!confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className={`${btnQuiet} text-bad`}>Delete page…</button>
        ) : (
          <form action={dAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="id" value={pageId} />
            <span className="text-sm">Delete this page for good?</span>
            <button className={`${btnQuiet} text-bad`}>Yes, delete</button>
            <button type="button" onClick={() => setConfirm(false)} className={btnQuiet}>Cancel</button>
          </form>
        )}
        <FormMessage state={dState?.ok ? null : dState} />
      </div>
    </section>
  );
}
