import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { card } from "@/components/ui";
import { hasRole, requireWs } from "@/lib/workspaces";
import { getDashboard } from "@/lib/stats";
import type { Status } from "@/lib/types";
import { ActivityBars } from "@/components/dashboard-bits";
import { ProgressRing } from "@/components/progress-ring";
import { TeamTable } from "./team-table";

export const metadata = { title: "Dashboard · Team Workspace" };

const statusMeta: [Status, string, string][] = [
  ["todo", "To do", "bg-ink-3/40"], ["in_progress", "In progress", "bg-primary"], ["blocked", "Blocked", "bg-bad"], ["done", "Done", "bg-ink-2"],
];

export default async function DashboardPage({ params }: PageProps<"/w/[slug]/dashboard">) {
  const { slug } = await params;
  const { user, profile, workspace, role } = await requireWs(slug);
  const d = await getDashboard(workspace.id, user.id, hasRole(role, "admin"), profile.timezone);
  if (d.error) return <EmptyState title="Couldn't load the dashboard" hint={d.error} />;

  const hour = new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: profile.timezone || "UTC" });
  const greet = Number(hour) < 12 ? "Good morning" : Number(hour) < 18 ? "Good afternoon" : "Good evening";
  const first = (profile.full_name || "there").split(" ")[0];
  const stats: [string, number, string][] = [
    ["Open", d.cards.open, ""], ["Overdue", d.cards.overdue, d.cards.overdue ? "text-bad" : ""],
    ["Due this week", d.cards.dueWeek, ""], ["Done in 7 days", d.cards.done7, "text-primary"],
  ];
  const total = Object.values(d.statusCounts).reduce((a, b) => a + b, 0);
  const sum14 = d.activity.reduce((a, x) => a + x.count, 0);
  const max = Math.max(1, ...d.activity.map((x) => x.count));

  return (
    <div className="space-y-8">
      <header>
        <p className="font-mono text-xs text-ink-3">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: profile.timezone || "UTC" })}</p>
        <h1 className="mt-1 font-display text-4xl tracking-normal">{greet}, {first}</h1>
      </header>

      <section className={`${card} flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:gap-10`}>
        <ProgressRing value={d.cards.progress} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-medium">Where the society stands</h2>
          <p className="mt-1 text-sm text-ink-2">
            {d.cards.overdue > 0 ? `${d.cards.overdue} overdue, ${d.cards.open} open.` : d.cards.open > 0 ? `${d.cards.open} open and nothing overdue.` : "Nothing open right now."}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {stats.map(([k, v, cls]) => (
              <div key={k} className="border-l border-line pl-3">
                <dt className="text-xs text-ink-3">{k}</dt>
                <dd className={`mt-0.5 font-mono text-xl font-medium tabular-nums ${cls}`}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section className={`${card} space-y-4 p-5`}>
          <h2 className="text-sm font-medium">Activity, last 14 days</h2>
          <div role="img" aria-label={`${sum14} progress updates in the last 14 days`}><ActivityBars data={d.activity} /></div>
          <p className="font-mono text-xs text-ink-3">{sum14} updates · busiest day {max === 1 && sum14 === 0 ? "none" : max}</p>
        </section>

        <section className={`${card} space-y-4 p-5`}>
          <h2 className="text-sm font-medium">Status of assignments</h2>
          {total === 0 ? <p className="text-sm text-ink-2">No assignments yet.</p> : (
            <>
              <div className="flex h-2 overflow-hidden rounded-full bg-sunken">
                {statusMeta.map(([k, , cls]) => d.statusCounts[k] > 0 && <div key={k} className={cls} style={{ width: `${(d.statusCounts[k] / total) * 100}%` }} />)}
              </div>
              <ul className="space-y-1.5 text-sm">
                {statusMeta.map(([k, label, cls]) => (
                  <li key={k} className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${cls}`} aria-hidden /> <span className="flex-1 text-ink-2">{label}</span>
                    <span className="font-mono tabular-nums">{d.statusCounts[k]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Needs attention</h2>
        {d.attention.length === 0 ? <p className="text-sm text-ink-2">Nothing overdue or blocked.</p> : (
          <ul className={`${card} divide-y divide-line`}>
            {d.attention.map((x) => (
              <li key={x.key}>
                <Link href={`/w/${slug}/tasks/${x.task_id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-sunken">
                  <span className="truncate">{x.label}</span>
                  <span className="shrink-0 font-mono text-xs text-bad">{x.why}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Team</h2>
        <div className={card}>{d.members.length === 0 ? <p className="p-5 text-sm text-ink-2">No members yet.</p> : <TeamTable slug={slug} members={d.members} />}</div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Recent activity</h2>
          {d.feed.length === 0 ? <EmptyState title="No activity yet" hint="Progress updates show up here." /> : (
            <ul className={`${card} divide-y divide-line`}>
              {d.feed.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <Avatar name={x.who?.full_name ?? "?"} url={x.who?.avatar_url ?? null} size={24} />
                  <p className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{x.who?.full_name ?? "Someone"}</span> moved <Link href={`/w/${slug}/tasks/${x.task_id}`} className="underline decoration-line underline-offset-2 hover:decoration-ink">{x.title}</Link> to <span className="font-mono tabular-nums">{x.progress}%</span>
                  </p>
                  <time dateTime={x.created_at} className="shrink-0 font-mono text-xs text-ink-3">{formatDistanceToNow(new Date(x.created_at), { addSuffix: true })}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium">My snapshot</h2>
          <div className={`${card} space-y-3 p-5`}>
            {d.me ? (
              <dl className="space-y-2 text-sm">
                {([["Open tasks", d.me.open], ["Avg progress", `${d.me.avgProgress}%`], ["Updates, 7 d", d.me.updates7], ["Check-in streak", `${d.me.streak ?? 0} d`]] as [string, string | number][]).map(([k, v]) => (
                  <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd className="font-mono tabular-nums">{v}</dd></div>
                ))}
              </dl>
            ) : <p className="text-sm text-ink-2">No profile data yet.</p>}
            <Link href="/my-day" className="inline-block text-sm text-primary underline underline-offset-2">Open My day</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
