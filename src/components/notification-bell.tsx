"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { unreadCount } from "@/app/(app)/inbox/actions";

/** Unread badge. Polls every 60s and when the tab regains focus (Realtime is a later upgrade). */
export function useUnreadCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => unreadCount().then((c) => live && setN(c)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    window.addEventListener("focus", load);
    return () => { live = false; clearInterval(t); window.removeEventListener("focus", load); };
  }, []);
  return n;
}

// The count is passed in so the sidebar and the mobile top bar share one poll.
export function NotificationBell({ count: n }: { count: number }) {
  return (
    <Link href="/inbox" aria-label={n ? `Inbox, ${n} unread` : "Inbox"} className="relative grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
      <Bell className="size-5" strokeWidth={1.5} aria-hidden />
      {n > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-urgent px-1 text-[10px] font-medium leading-4 text-background">{n > 9 ? "9+" : n}</span>}
    </Link>
  );
}
