"use client";

import { btnPrimary, card } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className={`${card} p-8 text-center`}>
      <h1 className="text-base font-medium">Something went wrong</h1>
      <p className="mt-1 text-sm text-ink-2">Try again in a moment.</p>
      <button onClick={reset} className={`${btnPrimary} mt-4`}>Retry</button>
    </div>
  );
}
