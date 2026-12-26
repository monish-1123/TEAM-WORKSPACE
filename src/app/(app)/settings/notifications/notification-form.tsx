"use client";

import { useState, useTransition } from "react";
import { btnPrimary, btnQuiet } from "@/components/ui";
import type { ActionResult } from "@/lib/types";
import { savePrefs, savePushSubscription, sendTest } from "./actions";

function b64ToUint8(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function NotificationForm({ initial }: { initial: { email_enabled: boolean; push_enabled: boolean; remind_at: string } }) {
  const [email, setEmail] = useState(initial.email_enabled);
  const [push, setPush] = useState(initial.push_enabled);
  const [time, setTime] = useState(initial.remind_at);
  const [msg, setMsg] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => start(async () => setMsg(await fn().catch(() => ({ ok: false, error: "That didn't work. Check your connection and try again." }))));

  const enablePush = () => run(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return { ok: false, error: "This browser doesn't support push. On iPhone, add the site to the Home Screen first." };
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!key) return { ok: false, error: "Push isn't configured on the server" };
    if ((await Notification.requestPermission()) !== "granted") return { ok: false, error: "Notification permission was denied" };
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    // start fresh: an old subscription may belong to someone else who used this browser, and saved ones cannot be changed
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(key) });
    const r = await savePushSubscription({ ...sub.toJSON(), userAgent: navigator.userAgent });
    if (r.ok) setPush(true);
    return r;
  });

  const check = "size-4 accent-[var(--primary)]";
  return (
    <div className="max-w-md space-y-6">
      <div className="space-y-3">
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className={check} checked={email} onChange={(e) => setEmail(e.target.checked)} /> Email me a daily digest</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className={check} checked={push} onChange={(e) => setPush(e.target.checked)} /> Send push notifications</label>
        <label className="flex items-center gap-3 text-sm">
          Remind me at
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-8 rounded-lg border border-line bg-surface px-3 font-mono text-sm" />
          <span className="text-xs text-ink-3">your timezone</span>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} onClick={() => run(() => savePrefs({ email_enabled: email, push_enabled: push, remind_at: time }))} className={btnPrimary}>Save</button>
        <button disabled={pending} onClick={enablePush} className={btnQuiet}>Enable push on this device</button>
        <button disabled={pending} onClick={() => run(() => sendTest("email"))} className={btnQuiet}>Send me a test email</button>
        <button disabled={pending} onClick={() => run(() => sendTest("push"))} className={btnQuiet}>Send me a test push</button>
      </div>
      {msg && (msg.ok ? <p role="status" className="text-sm text-link">Done</p> : <p role="alert" className="text-sm text-bad">{msg.error}</p>)}
    </div>
  );
}
