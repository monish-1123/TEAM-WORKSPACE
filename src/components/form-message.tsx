"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/types";

// Success becomes a toast (the old inline "Saved" is gone); errors stay inline next to the form.
export function FormMessage({ state }: { state: ActionResult | null }) {
  useEffect(() => {
    if (state?.ok) toast.success("Saved");
  }, [state]);
  if (!state || state.ok) return null;
  return <p role="alert" className="text-sm text-danger">{state.error}</p>;
}
