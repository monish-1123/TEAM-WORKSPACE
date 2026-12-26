import Link from "next/link";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AppNotification } from "@/lib/types";
import { MarkAllButton } from "./mark-all-button";
import { OpenLink } from "./open-link";

export const metadata = { title: "Inbox" };

const dayLabel = (d: Date) => (isToday(d) ? "Today" : isYesterday(d) ? "Yesterday" : format(d, "d MMM yyyy"));

export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  const sp = await searchParams;
  await requireUser();
  const tab = sp.tab === "unread" || sp.tab === "mentions" ? sp.tab : "all";
  const supabase = await createClient();
  let q = supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
  if (tab === "unread") q = q.is("read_at", null);
  if (tab === "mentions") q = q.eq("kind", "mention");
  const { data, error } = await q;
  if (error) return <EmptyState title="Couldn't load your inbox" hint={error.message} />;
  const items = (data ?? []) as AppNotification[];
  const groups = new Map<string, AppNotification[]>();
  for (const n of items) {
    const k = dayLabel(new Date(n.created_at));
    groups.set(k, [...(groups.get(k) ?? []), n]);
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Inbox" description="Assignments, comments and invites." actions={<MarkAllButton />} />
      <nav className="mb-5 flex gap-1" aria-label="Filter">
        {([["all", "All"], ["unread", "Unread"], ["mentions", "Mentions"]] as const).map(([k, l]) => (
          <Link key={k} href={k === "all" ? "/inbox" : `/inbox?tab=${k}`} aria-current={tab === k ? "page" : undefined}
            className={`h-8 rounded-md px-3 text-sm leading-8 ${tab === k ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent"}`}>{l}</Link>
        ))}
      </nav>
      {items.length === 0 ? <EmptyState title={tab === "unread" ? "All caught up" : "Nothing here yet"} hint="When someone assigns you a task or replies to you, it shows up here." /> : (
        [...groups].map(([day, list]) => (
          <section key={day} className="mb-6">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-subtle-foreground">{day}</h2>
            <ul className="stagger divide-y divide-border border-y border-border">
              {list.map((n) => (
                <li key={n.id}>
                  <OpenLink id={n.id} unread={!n.read_at} href={n.url} className="flex items-start gap-3 px-4 py-3 hover:bg-accent">
                    <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-primary"}`} />
                    <span className="min-w-0 flex-1"><span className={`block text-sm ${n.read_at ? "" : "font-medium"}`}>{n.title}</span>{n.body && <span className="block truncate text-[13px] text-muted-foreground">{n.body}</span>}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span>
                  </OpenLink>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <p className="sr-only"><Inbox aria-hidden /></p>
    </div>
  );
}
