"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/form-message";
import { btnQuiet } from "@/components/ui";
import { deleteTask, setArchived } from "../../actions";

export function DangerZone({ slug, id, archived }: { slug: string; id: string; archived: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const [aState, aAction] = useActionState(setArchived, null);
  const [dState, dAction] = useActionState(deleteTask, null);
  return (
    <section className="max-w-2xl space-y-3 border-t border-line pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <form action={aAction}>
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="archived" value={String(!archived)} />
          <button className={btnQuiet}>{archived ? "Unarchive" : "Archive"}</button>
        </form>
        {!confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className={`${btnQuiet} text-bad`}>Delete…</button>
        ) : (
          <form action={dAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="id" value={id} />
            <span className="text-sm">Delete this task and its progress?</span>
            <button className={`${btnQuiet} text-bad`}>Yes, delete</button>
            <button type="button" onClick={() => setConfirm(false)} className={btnQuiet}>Cancel</button>
          </form>
        )}
      </div>
      <FormMessage state={aState?.ok ? null : aState} />
      <FormMessage state={dState?.ok ? null : dState} />
    </section>
  );
}
