"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/types";

// Success becomes a toast (the old inline "Saved" is gone); errors stay inline next to the form.
export function FormMessage({ state }: { state: ActionResult | null }) {
  // a page kept hidden by the router runs its effects again when it comes back; toast each result once
  const seen = useRef<ActionResult | null>(null);
  useEffect(() => {
    if (state?.ok && seen.current !== state) toast.success("Saved");
    seen.current = state;
  }, [state]);
  if (!state || state.ok) return null;
  return <p role="alert" className="text-sm text-danger">{state.error}</p>;
}
