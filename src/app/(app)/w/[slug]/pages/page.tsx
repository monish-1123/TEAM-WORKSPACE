import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Lock, Plus, Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { btnPrimary } from "@/components/ui";
import { ViewTabLink } from "@/components/view-tabs";
import { hasRole, requireWs } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Pages" };

type Row = { id: string; title: string; owner_id: string; visibility: "private" | "team" | "space"; updated_at: string };

export default async function PagesPage({ params, searchParams }: PageProps<"/w/[slug]/pages">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { user, workspace, role } = await requireWs(slug);
  const personal = workspace.kind === "personal"; // nobody else is in there, so nothing is shared
  const isAdmin = !personal && hasRole(role, "admin");
  const showAll = isAdmin && sp.tab === "all";
  const supabase = await createClient();
  const [pg, sh, pr] = await Promise.all([
    supabase.from("pages").select("id, title, owner_id, visibility, updated_at").eq("workspace_id", workspace.id).order("updated_at", { ascending: false }),
    supabase.from("page_shares").select("page_id").eq("user_id", user.id),
    supabase.from("profiles").select("id, full_name"),
  ]);
  if (pg.error) return <EmptyState title="Couldn't load pages" hint={pg.error.message} />;
  const pages = (pg.data ?? []) as Row[];
  const shared = new Set((sh.data ?? []).map((r) => r.page_id as string));
  const owners = new Map((pr.data ?? []).map((p) => [p.id as string, p.full_name as string]));

  const mine = pages.filter((p) => p.owner_id === user.id);
  const sharedWithMe = pages.filter((p) => p.owner_id !== user.id && shared.has(p.id));
  const team = pages.filter((p) => p.owner_id !== user.id && !shared.has(p.id) && p.visibility !== "private");
  const sections = showAll || personal ? [[personal ? "My pages" : "All pages", pages]] as const : [["My pages", mine], ["Shared with me", sharedWithMe], ["Team pages", team]] as const;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Pages</h1>
        <Link href={`/w/${slug}/pages/new`} className={btnPrimary}><Plus className="size-4" strokeWidth={1.5} /> New page</Link>
      </div>
      {isAdmin && (
        <nav className="flex gap-1" aria-label="Page view">
          {[["", "Mine and shared"], ["all", "All pages"]].map(([k, label]) => (
            <ViewTabLink key={k} group="pages" href={k ? `/w/${slug}/pages?tab=${k}` : `/w/${slug}/pages`} active={(showAll ? "all" : "") === k}>{label}</ViewTabLink>
          ))}
        </nav>
      )}
      {sections.map(([label, list]) => (
        <section key={label} className="space-y-3">
          {!personal && <h2 className="text-sm font-medium">{label}</h2>}
          {list.length === 0 ? <EmptyState title={label === "My pages" ? "No pages yet" : "Nothing here"} hint={personal ? "Create one. Only you can see it." : label === "My pages" ? "Create one. It's private until you share it." : undefined} /> : (
            <ul className={"stagger divide-y divide-line border-y border-line"}>
              {list.map((p) => (
                <li key={p.id}>
                  <Link href={`/w/${slug}/pages/${p.id}`} className="flex items-center gap-3 px-2.5 py-2 transition-colors hover:bg-sunken">
                    {p.visibility !== "private" ? <Users className="size-4 shrink-0 text-ink-2" strokeWidth={1.5} aria-label="Team" /> : <Lock className="size-4 shrink-0 text-ink-2" strokeWidth={1.5} aria-label="Private" />}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.title}</span>
                    {p.owner_id !== user.id && <span className="hidden text-xs text-ink-2 sm:block">{owners.get(p.owner_id) ?? "Someone"}</span>}
                    <span className="shrink-0 font-mono text-xs text-ink-3">{formatDistanceToNow(new Date(p.updated_at), { addSuffix: true })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
