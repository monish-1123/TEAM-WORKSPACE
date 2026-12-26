import Link from "next/link";
import { FileText } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TaskList } from "@/components/home/home-tasks";
import { StatCard } from "@/components/stat-card";
import { getHome } from "@/lib/home";
import { createClient } from "@/lib/supabase/server";
import { PERSONAL } from "@/lib/workspaces";

const more = "text-sm text-muted-foreground hover:text-foreground";

/** The overview of someone's own space: what is open and what they wrote last. */
export async function PersonalOverview({ userId, tz, workspaceId }: { userId: string; tz: string; workspaceId: string }) {
  const supabase = await createClient();
  const [{ open }, pages, tables] = await Promise.all([
    getHome(userId, tz),
    supabase.from("pages").select("id, title", { count: "exact" }).eq("workspace_id", workspaceId).order("updated_at", { ascending: false }).limit(5),
    supabase.from("db_tables").select("id, name, icon").eq("workspace_id", workspaceId).eq("kind", "custom").is("deleted_at", null).order("created_at"),
  ]);
  const tasks = open.filter((t) => t.slug === PERSONAL);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title">Personal space</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Only you can see what is in here.</p>
      </header>
      <section className="grid grid-cols-2 gap-4">
        <StatCard label="Open tasks" value={tasks.length} />
        <StatCard label="Pages" value={pages.count ?? 0} />
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-medium">Open tasks</h2><Link href={`/w/${PERSONAL}/tasks`} className={more}>All tasks</Link></div>
        {tasks.length === 0 ? <EmptyState title="Nothing open" hint="Press New in the sidebar to add a task for yourself." /> : <TaskList tasks={tasks.slice(0, 5)} />}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-medium">Latest pages</h2><Link href={`/w/${PERSONAL}/pages`} className={more}>All pages</Link></div>
        {!pages.data?.length ? <EmptyState title="No pages yet" hint="Notes you write here stay yours." /> : (
          <ul className="divide-y divide-border border-y border-border">
            {pages.data.map((p) => <li key={p.id as string}><Link href={`/w/${PERSONAL}/pages/${p.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent"><FileText className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden /><span className="truncate font-medium">{p.title as string}</span></Link></li>)}
          </ul>
        )}
      </section>
      {!!tables.data?.length && (
        <section>
          <h2 className="mb-3 text-sm font-medium">Tables</h2>
          <ul className="divide-y divide-border border-y border-border">
            {tables.data.map((t) => <li key={t.id as string}><Link href={`/w/${PERSONAL}/t/${t.id}`} className="flex items-center gap-3 px-2.5 py-2 text-sm hover:bg-accent"><span aria-hidden>{(t.icon as string) || "▦"}</span><span className="truncate font-medium">{t.name as string}</span></Link></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
