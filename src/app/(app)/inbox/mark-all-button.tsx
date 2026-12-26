"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markAllRead } from "./actions";

export function MarkAllButton() {
  const [pending, start] = useTransition();
  return <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => { await markAllRead(); window.dispatchEvent(new Event("tw-unread")); })}>Mark all read</Button>;
}
