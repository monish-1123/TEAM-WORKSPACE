"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Swap } from "./motion";
import { btnPrimary } from "./ui";

// idle -> spinner (instant feedback) -> "Saved" tick for 1.4s, unless the form shows an inline error.
export function SubmitButton({ children, className = btnPrimary }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);
  const was = useRef(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const finished = was.current && !pending;
    was.current = pending;
    if (finished && !ref.current?.closest("form")?.querySelector('[role="alert"]')) {
      setDone(true);
      const t = setTimeout(() => setDone(false), 1400);
      return () => { clearTimeout(t); setDone(false); };
    }
  }, [pending]);
  const state = pending ? "pending" : done ? "done" : "idle";
  return (
    <button ref={ref} type="submit" disabled={pending} aria-live="polite" className={`${className} disabled:opacity-60`}>
      <Swap id={state}>
        {state === "pending" && <><Loader2 className="size-3.5 animate-spin" aria-hidden />Saving</>}
        {state === "done" && <><Check className="size-3.5" strokeWidth={2.5} aria-hidden />Saved</>}
        {state === "idle" && children}
      </Swap>
    </button>
  );
}
