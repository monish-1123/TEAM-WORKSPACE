"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { unreadCount } from "@/app/(app)/inbox/actions";

/** Unread badge. Loads again when a notification arrives (use-live.ts) or is marked read, when the tab regains focus, and every 60s in case the live connection is down. */
export function useUnreadCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => unreadCount().then((c) => live && setN(c)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    window.addEventListener("focus", load);
    window.addEventListener("tw-unread", load);
    return () => { live = false; clearInterval(t); window.removeEventListener("focus", load); window.removeEventListener("tw-unread", load); };
  }, []);
  return n;
}

// The count is passed in so the sidebar and the mobile top bar share one poll.
export function NotificationBell({ count: n }: { count: number }) {
  return (
    <Link href="/inbox" aria-label={n ? `Inbox, ${n} unread` : "Inbox"} className="relative grid size-7 pointer-coarse:size-10 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
      <Bell className="size-4" strokeWidth={1.5} aria-hidden />
      {n > 0 && <span aria-hidden className="absolute right-1 top-1 size-1.5 pointer-coarse:right-2.5 pointer-coarse:top-2.5 rounded-full bg-urgent" />}
    </Link>
  );
}
