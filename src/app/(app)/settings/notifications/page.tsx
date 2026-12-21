import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NotificationForm } from "./notification-form";

export const metadata = { title: "Notifications · Team Workspace" };

export default async function NotificationsPage() {
  const { user } = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("notification_prefs").select("*").eq("user_id", user.id).maybeSingle();
  return (
    <div className="space-y-6">
      <div>
        <Link href="/settings" className="text-xs text-ink-2 hover:underline">Settings</Link>
        <h1 className="text-xl font-medium tracking-tight">Notifications</h1>
        <p className="mt-1 text-sm text-ink-2">A morning digest of overdue, due-today and in-progress tasks.</p>
      </div>
      <NotificationForm initial={{ email_enabled: data?.email_enabled ?? false, push_enabled: data?.push_enabled ?? false, remind_at: String(data?.remind_at ?? "08:00").slice(0, 5) }} />
    </div>
  );
}
