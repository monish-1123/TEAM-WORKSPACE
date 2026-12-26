import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { CheckSquare, FileText, Lock, Plus, Settings, ShieldCheck, Table2 } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { TaskRows, type Face } from "@/components/task-rows";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { createClient } from "@/lib/supabase/server";
import { openFirst } from "@/lib/task-column";
import type { Space, TaskOverview } from "@/lib/types";
import { canCreateSpaces, canCreateTasks, requireWs } from "@/lib/workspaces";

export const metadata = { title: "Space" };
const ACCESS: Record<string, string> = { open: "Open", closed: "Closed", private: "Private", admins: "Admins only" };

export default async function SpacePage({ params }: PageProps<"/w/[slug]/s/[id]">) {
  const { slug, id } = await params;
  const { user, profile, workspace, role: wsRole } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  // all queries only need the id, so they run together; RLS hides what you cannot see
  const [spaceRes, kids, pages, tables, mem, role, work, who] = await Promise.all([
    supabase.from("spaces").select("*").eq("id", id).maybeSingle(),
    supabase.from("spaces").select("id, name, icon, color, access").eq("parent_space_id", id).is("deleted_at", null).order("position").order("name"),
    supabase.from("pages").select("id, title, icon, updated_at").eq("space_id", id).is("parent_page_id", null).is("deleted_at", null).order("updated_at", { ascending: false }),
    supabase.from("db_tables").select("id, name, icon, updated_at").eq("space_id", id).is("deleted_at", null).order("created_at"),
    supabase.from("space_members").select("user_id, role").eq("space_id", id),
    supabase.rpc("space_role", { sp: id }),
    supabase.from("task_overview").select("*").eq("space_id", id).eq("archived", false).order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("task_assignees").select("task_id, progress, profiles(id, full_name, avatar_url), tasks!inner(space_id)").eq("tasks.space_id", id).order("user_id"),
  ]);
  const sp = spaceRes.data as Space | null;
  if (!sp || sp.workspace_id !== workspace.id || sp.deleted_at) notFound();
  const mine = (role.data as string | null) ?? "viewer";
  const canEdit = mine === "owner" || mine === "editor";
  const tasks = ((work.data ?? []) as TaskOverview[]).sort(openFirst);
  const faces = new Map<string, Face[]>();
  if (workspace.kind !== "personal") for (const r of who.data ?? []) {
    const p = r.profiles as unknown as { id: string; full_name: string; avatar_url: string | null } | null;
    if (p) faces.set(r.task_id, [...(faces.get(r.task_id) ?? []), { id: p.id, name: p.full_name, url: p.avatar_url, progress: r.progress }]);
  }
  const isOwner = mine === "owner" || (mem.data ?? []).some((m) => m.user_id === user.id && m.role === "owner");

  return (
    <div className="space-y-8">
      <PageHeader
        crumbs={[{ label: workspace.name, href: `/w/${slug}` }, { label: "Spaces" }]}
        title={<span className="flex items-center gap-3"><WorkspaceIcon name={sp.name} icon={sp.icon} color={sp.color} size={36} />{sp.name}</span>}
        description={sp.description || undefined}
        actions={<>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            {sp.access === "admins" ? <ShieldCheck className="size-3.5" aria-hidden /> : sp.access === "private" ? <Lock className="size-3.5" aria-hidden /> : null}{ACCESS[sp.access]}
          </span>
          {isOwner && <Link href={`/w/${slug}/s/${id}/settings`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-accent"><Settings className="size-4" aria-hidden />Settings</Link>}
        </>}
      />
      {!canEdit && <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">You can read this space but not change it. Ask a space owner for edit access.</p>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          {canCreateTasks(workspace, wsRole) && <Link href={`/w/${slug}/tasks/new?space=${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-accent"><CheckSquare className="size-4" aria-hidden />New task</Link>}
          <Link href={`/w/${slug}/pages/new?space=${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"><Plus className="size-4" aria-hidden />New page</Link>
          <Link href={`/w/${slug}/t/new?space=${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-accent"><Table2 className="size-4" aria-hidden />New table</Link>
          {canCreateSpaces(workspace, wsRole) && <Link href={`/w/${slug}/spaces/new?parent=${id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-accent"><Plus className="size-4" aria-hidden />Sub-space</Link>}
        </div>
      )}

      {(kids.data ?? []).length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-medium">Sub-spaces</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(kids.data ?? []).map((k) => <li key={k.id as string}><Link href={`/w/${slug}/s/${k.id}`} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-accent"><WorkspaceIcon name={k.name as string} icon={k.icon as string} color={k.color as string} size={24} /><span className="truncate">{k.name as string}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-sm font-medium">Tasks</h2>
        {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks yet.</p> : <ul className="divide-y divide-line border-y border-line"><TaskRows slug={slug} tasks={tasks} tz={profile.timezone} faces={faces} /></ul>}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Tables</h2>
        {(tables.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No tables yet.</p> : (
          <ul className="divide-y divide-border border-y border-border">
            {(tables.data ?? []).map((t) => <li key={t.id as string}><Link href={`/w/${slug}/t/${t.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent"><Table2 className="size-4 text-dot-green" aria-hidden /><span className="flex-1 truncate font-medium">{t.name as string}</span><span className="font-mono text-xs text-muted-foreground">{formatDistanceToNow(new Date(t.updated_at as string), { addSuffix: true })}</span></Link></li>)}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Pages</h2>
        {(pages.data ?? []).length === 0 ? <EmptyState title="No pages yet" hint={canEdit ? "Create the first page in this space." : undefined} /> : (
          <ul className="divide-y divide-border border-y border-border">
            {(pages.data ?? []).map((p) => <li key={p.id as string}><Link href={`/w/${slug}/pages/${p.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent"><FileText className="size-4 text-dot-blue" aria-hidden /><span className="flex-1 truncate font-medium">{(p.title as string) || "Untitled"}</span><span className="font-mono text-xs text-muted-foreground">{formatDistanceToNow(new Date(p.updated_at as string), { addSuffix: true })}</span></Link></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
