import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Space } from "@/lib/types";
import { getWorkspace, hasRole } from "@/lib/workspaces";
import { GettingStarted } from "./getting-started";
import { LeaveButton } from "./leave-button";
import { PersonalOverview } from "./personal-overview";

export const metadata = { title: "Workspace" };

const ACCESS: Record<string, string> = { open: "Open", closed: "Closed", private: "Private", admins: "Admins only" };

export default async function WorkspaceOverview({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const { user, profile } = await requireUser();
  const { workspace: w, role } = await getWorkspace(slug, user.id);
  if (w.kind === "personal") return <PersonalOverview userId={user.id} tz={profile.timezone} workspaceId={w.id} />;
  const supabase = await createClient();
  const [members, open, spaces, tablesRes, anyTask, anyPage] = await Promise.all([
    supabase.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("workspace_id", w.id),
    // shortcut: counts at most 1000 tasks (one Supabase response), count in SQL once a workspace gets that big
    supabase.from("task_overview").select("assignee_count, done_count").eq("workspace_id", w.id).eq("archived", false),
    supabase.from("spaces").select("*").eq("workspace_id", w.id).is("parent_space_id", null).is("deleted_at", null).order("position"),
    supabase.from("db_tables").select("id, name, icon").eq("workspace_id", w.id).eq("kind", "custom").is("deleted_at", null).order("created_at"),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("workspace_id", w.id),
    supabase.from("pages").select("id", { count: "exact", head: true }).eq("workspace_id", w.id),
  ]);
  const tables = tablesRes.data ?? [];
  const list = (spaces.data ?? []) as Space[];
  const canManage = hasRole(role, "admin");
  const steps = [
    { label: "Invite a teammate", href: `/w/${w.slug}/settings`, done: (members.count ?? 0) > 1 },
    { label: "Create a task", href: `/w/${w.slug}/tasks/new`, done: (anyTask.count ?? 0) > 0 },
    { label: "Write a page", href: `/w/${w.slug}/pages/new`, done: (anyPage.count ?? 0) > 0 },
    { label: "Create a space", href: `/w/${w.slug}/spaces/new`, done: list.length > 0 },
  ];

  return (
    <div className="space-y-8">
      <section>
        <div className="h-28 rounded-md md:h-36" style={{ background: w.color }} />
        <div className="flex flex-wrap items-end gap-3 px-2">
          <WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={88} className="-mt-11 ring-4 ring-card" />
          <div className="min-w-0 flex-1 pt-3">
            <h1 className="page-title">{w.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{w.description || "No description yet."}</p>
          </div>
          <span className="rounded-sm bg-tag-grey px-1.5 py-0.5 text-xs font-medium capitalize text-tag-grey-fg">You are {role === "admin" ? "an admin" : `a${role === "owner" ? "n" : ""} ${role}`}</span>
          {canManage && <Link href={`/w/${w.slug}/settings`} className="rounded-md border border-border px-2.5 py-1 text-sm transition-colors hover:bg-accent">Settings</Link>}
          {role !== "owner" && <LeaveButton slug={w.slug} name={w.name} />}
        </div>
      </section>

      <GettingStarted slug={w.slug} steps={steps} />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Members" value={members.count ?? 0} />
        <StatCard label="Open tasks" value={(open.data ?? []).filter((t) => !(t.assignee_count > 0 && t.done_count === t.assignee_count)).length} />
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Members can create tasks</p>
          <p className="mt-1 text-2xl font-semibold">{w.members_can_create_tasks ? "On" : "Off"}</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium">Spaces</h2>
        {list.length === 0 ? (
          <EmptyState title="No spaces yet" hint="Spaces are the sections of a workspace, like channels. Use the + next to the workspace name in the sidebar." />
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {list.map((s) => (
              <li key={s.id}><Link href={`/w/${w.slug}/s/${s.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent">
                <span className="text-base" aria-hidden>{s.icon || "#"}</span>
                <span className="flex-1 truncate font-medium">{s.name}</span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  {s.access === "admins" ? <ShieldCheck className="size-3.5" aria-hidden /> : s.access === "private" ? <Lock className="size-3.5" aria-hidden /> : null}
                  {ACCESS[s.access]}
                </span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>

      {tables.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-medium">Tables</h2>
          <ul className="divide-y divide-border border-y border-border">
            {tables.map((t) => <li key={t.id as string}><Link href={`/w/${w.slug}/t/${t.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent"><span aria-hidden>{(t.icon as string) || "▦"}</span><span className="truncate font-medium">{t.name as string}</span></Link></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
