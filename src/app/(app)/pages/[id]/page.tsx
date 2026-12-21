import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Pencil } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { btnQuiet, card } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Page, PageShare, Profile } from "@/lib/types";
import { Editor } from "./editor";
import { SharePanel } from "./share-panel";

export const metadata = { title: "Page · Team Workspace" };

export default async function PageView({ params, searchParams }: PageProps<"/pages/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, profile } = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [pg, sh, pr] = await Promise.all([
    supabase.from("pages").select("*").eq("id", id).maybeSingle(),
    supabase.from("page_shares").select("*").eq("page_id", id),
    supabase.from("profiles").select("id, full_name, avatar_url").order("full_name"),
  ]);
  const page = pg.data as Page | null;
  if (!page) notFound(); // RLS hides pages the user can't see
  const shares = (sh.data ?? []) as PageShare[];
  const isAdmin = profile.role === "admin";
  const isOwner = page.owner_id === user.id;
  const canEdit = isAdmin || isOwner || shares.some((s) => s.user_id === user.id && s.can_edit);
  const canShare = isAdmin || isOwner;
  const editing = canEdit && sp.edit === "1";
  const people = (pr.data ?? []) as Pick<Profile, "id" | "full_name" | "avatar_url">[];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {!editing && <h1 className="truncate text-xl font-medium tracking-tight">{page.title}</h1>}
          <p className="font-mono text-xs text-ink-3">Last edited {formatDistanceToNow(new Date(page.updated_at), { addSuffix: true })}</p>
        </div>
        {canEdit && (
          <Link href={editing ? `/pages/${id}` : `/pages/${id}?edit=1`} className={btnQuiet}>
            {editing ? "Done" : <><Pencil className="size-4" strokeWidth={1.5} /> Edit</>}
          </Link>
        )}
      </div>
      {editing
        ? <Editor id={id} title={page.title} content={page.content} />
        : <article className={`${card} min-h-40 p-5`}>{page.content ? <Markdown>{page.content}</Markdown> : <p className="text-sm text-ink-2">Empty page.</p>}</article>}
      {canShare && <SharePanel pageId={id} visibility={page.visibility} shares={shares} people={people} ownerId={page.owner_id} />}
    </div>
  );
}
