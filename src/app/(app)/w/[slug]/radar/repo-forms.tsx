"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { btnQuiet } from "@/components/ui";
import { addRepo, removeRepo } from "./actions";

export function AddRepoForm({ slug }: { slug: string }) {
  const [state, action] = useActionState(addRepo, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="slug" value={slug} />
      <div className="flex gap-2">
        <input name="repo" required placeholder="owner/name or GitHub URL" aria-label="Repository" className="h-9 w-full max-w-sm rounded-lg border border-line bg-surface px-3 font-mono text-sm" />
        <SubmitButton className={btnQuiet}>Add repo</SubmitButton>
      </div>
      <FormMessage state={state?.ok ? null : state} />
    </form>
  );
}

export function RemoveRepoButton({ slug, id }: { slug: string; id: string }) {
  const [, action] = useActionState(removeRepo, null);
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id} />
      <button className="text-xs text-ink-3 hover:text-bad">Remove</button>
    </form>
  );
}
