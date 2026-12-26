import "server-only";
import nodemailer from "nodemailer";
import * as webpush from "web-push";
import { APP_NAME } from "@/lib/names";

export type PushSub = { endpoint: string; p256dh: string; auth: string };

let vapidReady = false;
function initVapid() {
  if (vapidReady) return true;
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: prv, VAPID_SUBJECT: subject } = process.env;
  if (!pub || !prv || !subject) return false;
  webpush.setVapidDetails(subject, pub, prv);
  return (vapidReady = true);
}

export const appUrl = () =>
  process.env.APP_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export async function sendEmail(to: string, subject: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) return { ok: false, error: "Email is not configured on the server" };
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await transport.sendMail({ from: `${APP_NAME} <${SMTP_USER}>`, to, subject, text });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Email failed" };
  }
}

// The services browsers use. Anyone can save an address, and the server must not be made to call any other.
const PUSH_HOST = /^https:\/\/([\w-]+\.)*(googleapis\.com|google\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)\//;

// gone = the browser unsubscribed, so the caller should delete the row
export async function sendPush(sub: PushSub, payload: { title: string; body: string; url: string }): Promise<{ ok: boolean; gone?: boolean; error?: string }> {
  if (!initVapid()) return { ok: false, error: "Push is not configured on the server" };
  if (!PUSH_HOST.test(sub.endpoint)) return { ok: false, error: "Unknown push service" };
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { timeout: 10_000 });
    return { ok: true };
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    return { ok: false, gone: code === 404 || code === 410, error: e instanceof Error ? e.message : "Push failed" };
  }
}
