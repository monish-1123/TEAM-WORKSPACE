import type { ActionResult } from "@/lib/types";

export function FormMessage({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return state.ok
    ? <p role="status" className="text-sm text-primary">Saved</p>
    : <p role="alert" className="text-sm text-bad">{state.error}</p>;
}
