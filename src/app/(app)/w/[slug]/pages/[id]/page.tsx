import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Pencil } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { StarButton } from "@/components/star-button";
import { btnQuiet } from "@/components/ui";
import { hasRole, requireWs } from "@/lib/workspaces";
import { createClient } from "@/lib/supabase/server";
import type { Page, PageShare, Profile } from "@/lib/types";
import { Editor } from "./editor";
import { SharePanel } from "./share-panel";

export const metadata = { title: "Page · Team Workspace" };

export default async function PageView({ params, searchParams }: PageProps<"/w/[slug]/pages/[id]">) {
  const { id, slug } = await params;
  const sp = await searchParams;
  const { user, workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [pg, sh, pr, star] = await Promise.all([
    supabase.from("pages").select("*").eq("id", id).maybeSingle(),
    supabase.from("page_shares").select("*").eq("page_id", id),
    supabase.from("workspace_members").select("profiles(id, full_name, avatar_url)").eq("workspace_id", workspace.id),
    supabase.from("favorites").select("item_id").eq("user_id", user.id).eq("kind", "page").eq("item_id", id).maybeSingle(),
  ]);
  const page = pg.data as Page | null;
  if (!page || page.workspace_id !== workspace.id) notFound(); // RLS hides pages the user can't see
  const shares = (sh.data ?? []) as PageShare[];
  const isAdmin = hasRole(role, "admin");
  const isOwner = page.owner_id === user.id;
  const canEdit = isAdmin || isOwner || shares.some((s) => s.user_id === user.id && s.can_edit);
  const canShare = isAdmin || isOwner;
  const editing = canEdit && sp.edit === "1";
  const people = (pr.data ?? []).map((r) => r.profiles as unknown as Pick<Profile, "id" | "full_name" | "avatar_url"> | null).filter((x): x is Pick<Profile, "id" | "full_name" | "avatar_url"> => !!x).sort((a, b) => a.full_name.localeCompare(b.full_name));

  return (
    <div className="mx-auto max-w-[var(--doc-width)] space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {!editing && <h1 className="doc-title">{page.title}</h1>}
          <p className="font-mono text-xs text-ink-3 mt-2">Last edited {formatDistanceToNow(new Date(page.updated_at), { addSuffix: true })}</p>
        </div>
        <div className="flex items-center gap-2">
        <StarButton kind="page" id={id} starred={!!star.data} />
        {canEdit && (
          <Link href={editing ? `/w/${slug}/pages/${id}` : `/w/${slug}/pages/${id}?edit=1`} className={btnQuiet}>
            {editing ? "Done" : <><Pencil className="size-4" strokeWidth={1.5} /> Edit</>}
          </Link>
        )}
        </div>
      </div>
      {editing
        ? <Editor id={id} title={page.title} content={page.content} />
        : <article className="min-h-40 border-t border-line pt-5">{page.content ? <Markdown>{page.content}</Markdown> : <p className="text-sm text-ink-2">Empty page.</p>}</article>}
      {canShare && <SharePanel slug={slug} pageId={id} visibility={page.visibility} shares={shares} people={people} ownerId={page.owner_id} />}
    </div>
  );
}
