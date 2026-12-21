import Link from "next/link";
import { format } from "date-fns";
import { requireUser } from "@/lib/auth";
import { card } from "@/components/ui";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Settings · Team Workspace" };

export default async function SettingsPage() {
  const { profile } = await requireUser();
  const facts = [
    ["Email", profile.email ?? "-"],
    ["Role", profile.role],
    ["Club position", profile.club_position ?? "Not set"],
    ["Joined", format(new Date(profile.joined_on + "T00:00:00"), "d MMM yyyy")],
  ];
  return (
    <div className="space-y-8">
      <h1 className="text-xl font-medium tracking-tight">Settings</h1>
      <SettingsForm profile={profile} />
      <Link href="/settings/notifications" className="block max-w-md text-sm text-primary underline underline-offset-2">Notification settings</Link>
      <section className={`${card} max-w-md p-5`}>
        <h2 className="text-sm font-medium">Set by admins</h2>
        <dl className="mt-3 space-y-2 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-ink-2">{k}</dt>
              <dd className="truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
