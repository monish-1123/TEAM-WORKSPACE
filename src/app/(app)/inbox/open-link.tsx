"use client";

import Link from "next/link";
import { markRead } from "./actions";

/** Opening a notification marks it read and updates the bell. */
export function OpenLink({ id, unread, ...props }: { id: string; unread: boolean } & React.ComponentProps<typeof Link>) {
  return <Link {...props} onClick={() => { if (unread) markRead(id).then(() => window.dispatchEvent(new Event("tw-unread"))).catch(() => {}); }} />;
}
