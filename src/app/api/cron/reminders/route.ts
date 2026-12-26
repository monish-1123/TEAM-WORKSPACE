import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { appUrl, sendEmail, sendPush } from "@/lib/notify";
import { removeOrphans, removeUnused } from "@/lib/page-files";
import { sendReminders } from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(given), digest(`Bearer ${secret}`));
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ error: "SUPABASE_SECRET_KEY missing" }, { status: 500 });

  const db = createAdminClient();
  const files = await removeOrphans(db);
  // reads every page, so not every 15 minutes
  const unused = new Date().getUTCHours() === 3 ? await removeUnused(db) : { removed: 0, error: undefined };
  try {
    const summary = await sendReminders(db, { email: sendEmail, push: sendPush }, appUrl());
    return NextResponse.json({ ...summary, removedFiles: files.removed + unused.removed, errors: [files.error, unused.error, ...summary.errors].filter(Boolean) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
