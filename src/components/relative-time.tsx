"use client";

import { formatDistanceToNow } from "date-fns";
import { useSyncExternalStore } from "react";

const tick = (cb: () => void) => {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
};

// Relative text, full date on hover. The server renders the absolute date; the client
// swaps in "5 hours ago" and refreshes it each minute (so prerender never reads the clock).
export function RelativeTime({ iso, timeZone }: { iso: string; timeZone?: string }) {
  const d = new Date(iso);
  const full = d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone });
  const text = useSyncExternalStore(tick, () => formatDistanceToNow(d, { addSuffix: true }), () => full);
  return <time dateTime={iso} title={full} suppressHydrationWarning className="font-mono text-xs text-subtle-foreground">{text}</time>;
}
