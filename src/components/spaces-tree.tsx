"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronRight, Lock, Plus, ShieldCheck } from "lucide-react";

export type SpaceNode = { id: string; slug: string; parentId: string | null; name: string; icon: string; access: string };

function Node({ node, kids, depth, all, activeId }: { node: SpaceNode; kids: SpaceNode[]; depth: number; all: SpaceNode[]; activeId: string | null }) {
  const [open, setOpen] = useState(true);
  const active = activeId === node.id;
  return (
    <li>
      <div className={`group flex h-8 items-center rounded-md text-[13px] transition-colors ${active ? "bg-primary-soft font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`} style={{ paddingLeft: 6 + depth * 14 }}>
        <button aria-label={open ? "Collapse" : "Expand"} aria-expanded={open} onClick={() => setOpen(!open)} className={`grid size-5 place-items-center rounded ${kids.length ? "" : "invisible"}`}>
          <ChevronRight className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
        </button>
        <Link href={`/w/${node.slug}/s/${node.id}`} className="flex min-w-0 flex-1 items-center gap-1.5 pr-2">
          <span aria-hidden className="w-4 shrink-0 text-center">{node.icon || "#"}</span>
          <span className="truncate">{node.name}</span>
          {node.access === "admins" ? <ShieldCheck className="ml-auto size-3 shrink-0" aria-label="Admins only" /> : node.access === "private" ? <Lock className="ml-auto size-3 shrink-0" aria-label="Private" /> : null}
        </Link>
      </div>
      {open && kids.length > 0 && (
        <ul>{kids.map((k) => <Node key={k.id} node={k} kids={all.filter((x) => x.parentId === k.id)} depth={depth + 1} all={all} activeId={activeId} />)}</ul>
      )}
    </li>
  );
}

/** Discord/Notion-style list of the spaces in the current workspace. RLS already removed the ones you cannot see. */
export function SpacesTree({ slug, spaces, canCreate }: { slug: string; spaces: SpaceNode[]; canCreate: boolean }) {
  const pathname = usePathname();
  const activeId = new RegExp(`^/w/${slug}/s/([^/]+)`).exec(pathname)?.[1] ?? null;
  const roots = spaces.filter((s) => s.parentId === null || !spaces.some((p) => p.id === s.parentId));
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between px-2.5 pb-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-subtle-foreground">Spaces</p>
        {canCreate && <Link href={`/w/${slug}/spaces/new`} aria-label="Create a space" title="Create a space" className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"><Plus className="size-3.5" aria-hidden /></Link>}
      </div>
      {roots.length === 0 ? <p className="px-2.5 py-1 text-xs text-subtle-foreground">No spaces yet</p> : (
        <ul>{roots.map((s) => <Node key={s.id} node={s} kids={spaces.filter((x) => x.parentId === s.id)} depth={0} all={spaces} activeId={activeId} />)}</ul>
      )}
    </div>
  );
}
