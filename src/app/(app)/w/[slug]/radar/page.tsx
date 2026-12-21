import { EmptyState } from "@/components/empty-state";
import { card } from "@/components/ui";
import { hasRole, requireWs } from "@/lib/workspaces";
import { loadRepo, type PR } from "@/lib/github";
import { createClient } from "@/lib/supabase/server";
import { AddRepoForm, RemoveRepoButton } from "./repo-forms";

export const metadata = { title: "Conflict radar · Team Workspace" };

export default async function RadarPage({ params }: PageProps<"/w/[slug]/radar">) {
  const { slug } = await params;
  const { workspace, role } = await requireWs(slug);
  const isAdmin = hasRole(role, "admin");
  const supabase = await createClient();
  const [r, p] = await Promise.all([
    supabase.from("repos").select("id, owner, name").eq("workspace_id", workspace.id).order("created_at"),
    supabase.from("workspace_members").select("profiles!inner(full_name, github_username)").eq("workspace_id", workspace.id).not("profiles.github_username", "is", null),
  ]);
  if (r.error) return <EmptyState title="Couldn't load repos" hint={r.error.message} />;
  const repos = r.data ?? [];
  const members = new Map((p.data ?? []).map((r) => r.profiles as unknown as { full_name: string; github_username: string }).map((m) => [String(m.github_username).toLowerCase(), m.full_name]));
  const radars = await Promise.all(repos.map((x) => loadRepo(x.owner, x.name)));
  const who = (pr: PR) => members.get(pr.author.toLowerCase()) ?? pr.author;

  const PrChip = ({ pr, extra }: { pr: PR; extra?: string }) => (
    <a href={pr.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm hover:underline">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pr.avatar && <img src={pr.avatar} alt="" className="size-5 rounded-full" />}
      <span className="min-w-0 truncate">#{pr.number} {pr.title}</span>
      <span className="shrink-0 text-xs text-ink-3">{who(pr)}{extra && ` · ${extra}`}</span>
    </a>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-medium tracking-tight">Conflict radar</h1>
        <p className="mt-1 text-sm text-ink-2">Files changed by more than one open pull request, so you can coordinate before merging. Refreshes every 5 minutes.</p>
      </div>
      {isAdmin && <AddRepoForm slug={slug} />}
      {repos.length === 0 && <EmptyState title="No repos yet" hint={isAdmin ? "Add a repo above." : "An admin can add repos."} />}
      {radars.map((rd, i) => (
        <section key={rd.repo} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-sm font-medium">{rd.repo}</h2>
            {isAdmin && <RemoveRepoButton slug={slug} id={repos[i].id} />}
          </div>
          {rd.error ? <EmptyState title="Couldn't load this repo" hint={rd.error} /> : (
            <>
              <div className="space-y-2">
                <h3 className="text-xs text-ink-2">Conflicts <span className="font-mono text-ink-3">{rd.conflicts.length}</span></h3>
                {rd.conflicts.length === 0 ? <p className="text-sm text-ink-2">No file is touched by two open PRs.</p> : (
                  <ul className={`${card} divide-y divide-line`}>
                    {rd.conflicts.map((c) => (
                      <li key={c.path} className="space-y-1.5 p-4">
                        <p className="font-mono text-sm text-warn">{c.path}</p>
                        {c.prs.map((x) => <PrChip key={x.pr.number} pr={x.pr} extra={`${x.changes} lines`} />)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {rd.hotZones.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs text-ink-2">Hot zones</h3>
                  <ul className={`${card} divide-y divide-line`}>
                    {rd.hotZones.map((z) => (
                      <li key={z.folder} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <span className="font-mono">{z.folder === "." ? "repo root" : `${z.folder}/`}</span>
                        <span className="font-mono text-xs text-ink-3">{z.prs.length} PRs</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="space-y-2">
                <h3 className="text-xs text-ink-2">Open pull requests <span className="font-mono text-ink-3">{rd.prs.length}</span></h3>
                {rd.prs.length === 0 ? <p className="text-sm text-ink-2">No open PRs.</p> : (
                  <ul className={`${card} divide-y divide-line`}>{rd.prs.map((pr) => <li key={pr.number} className="px-4 py-3"><PrChip pr={pr} /></li>)}</ul>
                )}
              </div>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
