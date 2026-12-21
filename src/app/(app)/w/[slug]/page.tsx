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

export const metadata = { title: "Workspace · Team Workspace" };

const ACCESS: Record<string, string> = { open: "Open", closed: "Closed", private: "Private", admins: "Admins only" };

export default async function WorkspaceOverview({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const { user } = await requireUser();
  const { workspace: w, role } = await getWorkspace(slug, user.id);
  const supabase = await createClient();
  const [members, open, spaces, tablesRes, anyTask, anyPage] = await Promise.all([
    supabase.from("workspace_members").select("user_id", { count: "exact", head: true }).eq("workspace_id", w.id),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("workspace_id", w.id).neq("status", "done"),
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
      <section className="overflow-hidden rounded-xl border border-border">
        <div className="h-32 md:h-44" style={{ background: `linear-gradient(135deg, ${w.color}, color-mix(in oklab, ${w.color} 45%, black))` }} />
        <div className="flex flex-wrap items-end gap-4 px-5 pb-5">
          <WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={88} className="-mt-11 ring-4 ring-card" />
          <div className="min-w-0 flex-1 pt-3">
            <h1 className="font-display text-3xl">{w.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{w.description || "No description yet."}</p>
          </div>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium capitalize text-primary">You are {role === "admin" ? "an admin" : `a${role === "owner" ? "n" : ""} ${role}`}</span>
          {canManage && <Link href={`/w/${w.slug}/settings`} className="rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-accent">Settings</Link>}
          {role !== "owner" && <LeaveButton slug={w.slug} name={w.name} />}
        </div>
      </section>

      <GettingStarted slug={w.slug} steps={steps} />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Members" value={members.count ?? 0} />
        <StatCard label="Open tasks" value={open.count ?? 0} />
        <div className="rounded-xl bg-card p-4 shadow-[var(--lift)]">
          <p className="text-xs text-muted-foreground">Members can create tasks</p>
          <p className="mt-1 text-2xl font-semibold">{w.members_can_create_tasks ? "On" : "Off"}</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium">Spaces</h2>
        {list.length === 0 ? (
          <EmptyState title="No spaces yet" hint="Spaces are the sections of a workspace, like channels. Use the + next to Spaces in the sidebar." />
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {list.map((s) => (
              <li key={s.id}><Link href={`/w/${w.slug}/s/${s.id}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent">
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
          <ul className="divide-y divide-border rounded-lg border border-border">
            {tables.map((t) => <li key={t.id as string}><Link href={`/w/${w.slug}/t/${t.id}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-accent"><span aria-hidden>{(t.icon as string) || "▦"}</span><span className="truncate font-medium">{t.name as string}</span></Link></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
