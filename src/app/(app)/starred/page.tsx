import Link from "next/link";
import { CheckSquare, FileText } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StarButton } from "@/components/star-button";
import { card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getMyWorkspaces } from "@/lib/workspaces";

export const metadata = { title: "Starred · Team Workspace" };

export default async function StarredPage() {
  const { user } = await requireUser();
  const supabase = await createClient();
  const [{ data: favs, error }, workspaces] = await Promise.all([
    supabase.from("favorites").select("kind, item_id, workspace_id").eq("user_id", user.id),
    getMyWorkspaces(user.id),
  ]);
  const ids = (kind: string) => (favs ?? []).filter((f) => f.kind === kind).map((f) => f.item_id as string);
  const [tasks, pages] = await Promise.all([
    supabase.from("tasks").select("id, title").in("id", ids("task")),
    supabase.from("pages").select("id, title").in("id", ids("page")),
  ]);
  const ws = new Map(workspaces.map((w) => [w.workspace.id, w.workspace]));
  const titles = new Map([...(tasks.data ?? []), ...(pages.data ?? [])].map((x) => [x.id as string, (x.title as string) || "Untitled"]));
  // stars on deleted or no-longer-visible items are simply not listed
  const items = (favs ?? []).flatMap((f) => {
    const w = ws.get(f.workspace_id as string), title = titles.get(f.item_id as string);
    return w && title ? [{ id: f.item_id as string, kind: f.kind as "task" | "page", title, workspace: w.name, href: `/w/${w.slug}/${f.kind}s/${f.item_id}` }] : [];
  });

  return (
    <div className="space-y-6">
      <h1 className="page-title">Starred</h1>
      {error ? <EmptyState title="Couldn't load your stars" hint={error.message} />
        : items.length === 0 ? <EmptyState title="Nothing starred yet" hint="Press the star on a task or page to keep it here." /> : (
          <ul className={`${card} divide-y divide-line`}>
            {items.map((x) => {
              const Icon = x.kind === "task" ? CheckSquare : FileText;
              return (
                <li key={x.id} className="flex items-center gap-4 px-4 py-2">
                  <Icon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                  <Link href={x.href} className="min-w-0 flex-1 hover:underline">
                    <span className="block truncate">{x.title}</span>
                    <span className="block truncate text-sm text-muted-foreground">{x.workspace}</span>
                  </Link>
                  <StarButton kind={x.kind} id={x.id} starred />
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}
