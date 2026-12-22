import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { requireUser } from "@/lib/auth";
import { getMyWorkspaces } from "@/lib/workspaces";

export const metadata = { title: "Workspaces · Team Workspace" };

export default async function WorkspacesPage() {
  const { user } = await requireUser();
  const mine = (await getMyWorkspaces(user.id)).filter((m) => m.workspace.kind === "team");
  return (
    <div>
      <PageHeader title="Workspaces" description="Everything you belong to." actions={<Link href="/workspaces/new" className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-sm font-medium text-primary-foreground"><Plus className="size-4" aria-hidden />New workspace</Link>} />
      <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {mine.map(({ workspace: w, role }) => (
          <li key={w.id}>
            <Link href={`/w/${w.slug}`} className="block overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-colors hover:bg-accent">
              <div className="h-14" style={{ background: w.color }} />
              <div className="flex items-center gap-3 p-4">
                <WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={40} className="-mt-9 ring-4 ring-card" />
                <div className="min-w-0 flex-1 pt-1"><p className="truncate font-medium">{w.name}</p><p className="truncate text-xs capitalize text-muted-foreground">{role}</p></div>
              </div>
              {w.description && <p className="line-clamp-2 px-4 pb-4 text-sm text-muted-foreground">{w.description}</p>}
            </Link>
          </li>
        ))}
        <li><Link href="/workspaces/new" className="flex h-full min-h-32 items-center justify-center gap-1.5 rounded-xl border border-border text-sm text-subtle-foreground hover:bg-accent"><Plus className="size-4" aria-hidden />New workspace</Link></li>
      </ul>
    </div>
  );
}
