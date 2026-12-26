"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useRef } from "react";
import type { ActionResult } from "@/lib/types";

/**
 * useActionState for a <form>; spread `form` onto it.
 * React resets a form after every action, even a failed one, and puts each <select> back to the value it first loaded with.
 * Submitting by hand skips that reset. `clear` empties a "create" or "add" form once it worked.
 */
export function useFormAction(action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>, clear = false) {
  const el = useRef<HTMLFormElement>(null);
  const [state, run, pending] = useActionState(async (prev: ActionResult | null, data: FormData): Promise<ActionResult> => {
    let ok = true;
    try {
      const r = await action(prev, data);
      ok = r.ok;
      return r;
    } catch (e) {
      unstable_rethrow(e); // a redirect is a success
      ok = false;
      return { ok: false, error: "Couldn't save. Check your connection and try again." };
    } finally {
      if (clear && ok) el.current?.reset();
    }
  }, null);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    el.current = e.currentTarget;
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(data));
  };
  return { state, pending, form: { action: run, onSubmit } };
}
