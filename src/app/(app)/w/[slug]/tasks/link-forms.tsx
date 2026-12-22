"use client";

import { useActionState, useRef } from "react";
import { X } from "lucide-react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { LINK_LABELS, detectKind, type LinkKind } from "@/lib/links";
import type { ActionResult } from "@/lib/types";
import { addLink, removeLink } from "./actions";

const field = "h-9 rounded-lg border border-line bg-surface px-3 text-sm";

export function AddLinkForm({ taskId }: { taskId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const kindRef = useRef<HTMLSelectElement>(null);
  const [state, action] = useActionState(async (prev: ActionResult | null, f: FormData) => {
    const r = await addLink(prev, f);
    if (r.ok) formRef.current?.reset();
    return r;
  }, null);
  return (
    <form ref={formRef} action={action} className="space-y-2">
      <input type="hidden" name="task_id" value={taskId} />
      <div className="flex flex-wrap gap-2">
        <input name="url" type="url" required placeholder="https://" aria-label="URL" className={`${field} min-w-56 flex-1`}
          onChange={(e) => { if (kindRef.current) kindRef.current.value = detectKind(e.target.value); }} />
        <input name="label" placeholder="Label (optional)" aria-label="Label" maxLength={100} className={`${field} w-44`} />
        <select ref={kindRef} name="kind" defaultValue="other" aria-label="Kind" className={field}>
          {(Object.keys(LINK_LABELS) as LinkKind[]).map((k) => <option key={k} value={k}>{LINK_LABELS[k]}</option>)}
        </select>
        <SubmitButton className={btnQuiet}>Add</SubmitButton>
      </div>
      <FormMessage state={state?.ok ? null : state} />
    </form>
  );
}

export function RemoveLinkButton({ id, taskId }: { id: string; taskId: string }) {
  const [, action] = useActionState(removeLink, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="task_id" value={taskId} />
      <button aria-label="Remove link" className="rounded-md p-1.5 text-ink-3 transition-colors hover:bg-sunken hover:text-ink"><X className="size-3.5" /></button>
    </form>
  );
}
