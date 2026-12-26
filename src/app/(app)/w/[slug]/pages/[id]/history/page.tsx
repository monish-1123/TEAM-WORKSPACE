import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/page-header";
import { RichText } from "@/components/rich-text";
import { unpack } from "@/lib/page-store";
import { createClient } from "@/lib/supabase/server";
import { hasRole, requireWs } from "@/lib/workspaces";
import { RestoreButton } from "./restore-button";

export const metadata = { title: "Page history" };

type Version = { id: string; title: string; content: string; content_json: unknown; edited_by: string | null; created_at: string };

export default async function PageHistory({ params, searchParams }: PageProps<"/w/[slug]/pages/[id]/history">) {
  const { id, slug } = await params;
  const sp = await searchParams;
  const { user, profile, workspace, role } = await requireWs(slug);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [pg, vs, pr, sh] = await Promise.all([
    supabase.from("pages").select("title, owner_id, workspace_id, created_at").eq("id", id).maybeSingle(),
    supabase.from("page_versions").select("*").eq("page_id", id).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name"),
    supabase.from("page_shares").select("can_edit").eq("page_id", id).eq("user_id", user.id).maybeSingle(),
  ]);
  if (!pg.data || pg.data.workspace_id !== workspace.id) notFound(); // RLS hides pages the user can't see
  const versions = (vs.data ?? []) as Version[];
  const names = new Map((pr.data ?? []).map((p) => [p.id as string, p.full_name as string]));
  // a row keeps the text that was replaced, when and by whom; so who wrote that text is in the row before it
  const written = (i: number) => (versions[i + 1] ? { by: versions[i + 1].edited_by, at: versions[i + 1].created_at } : { by: pg.data!.owner_id as string, at: versions.length < 30 ? (pg.data!.created_at as string) : null });
  const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
  const at = Math.max(0, versions.findIndex((v) => v.id === sp.v));
  const open = versions[at];
  const doc = open && unpack(open);
  const canEdit = hasRole(role, "admin") || pg.data.owner_id === user.id || !!sh.data?.can_edit;
  return (
    <div>
      <PageHeader crumbs={[{ label: "Pages", href: `/w/${slug}/pages` }, { label: pg.data.title as string, href: `/w/${slug}/pages/${id}` }]} title="Page history" description="The last 30 versions are kept. Bringing one back keeps the current one here too." />
      {!open ? <EmptyState title="No older versions yet" hint="Every time the page is saved, the text before it is kept here." /> : (
        <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="Versions"><ol className="flex flex-col gap-px max-lg:max-h-56 max-lg:overflow-y-auto">
            {versions.map((v, i) => (
              <li key={v.id}><Link href={`/w/${slug}/pages/${id}/history?v=${v.id}`} aria-current={i === at ? "page" : undefined} scroll={false}
                className={`block rounded-md px-2.5 py-2 text-sm hover:bg-accent ${i === at ? "bg-selected font-medium" : ""}`}>
                {written(i).at ? when(written(i).at!) : `Before ${when(v.created_at)}`}
                <span className="block truncate text-xs font-normal text-ink-2">{names.get(written(i).by ?? "") ?? "Someone"}</span>
              </Link></li>
            ))}
          </ol></nav>
          <article className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
              <h2 className="doc-title">{open.title}</h2>
              {canEdit && <RestoreButton slug={slug} pageId={id} versionId={open.id} />}
            </div>
            {!open.content.trim() ? <p className="text-sm text-ink-2">Empty page.</p> : doc ? <RichText doc={doc} /> : <Markdown>{open.content}</Markdown>}
          </article>
        </div>
      )}
    </div>
  );
}
