"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, ChevronRight, Folder, Leaf, Lock, Plus, ShieldCheck, User } from "lucide-react";

const ICONS: Record<string, typeof Folder> = { "📖": BookOpen, "📚": BookOpen, "🌿": Leaf, "🍃": Leaf, "🧬": Leaf, "👤": User };

function SpaceIcon({ icon, access }: { icon: string; access: string }) {
  const Icon = !icon || icon === "📁" ? (access === "private" ? Lock : Folder) : ICONS[icon];
  return Icon ? <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden /> : <span aria-hidden className="w-4 shrink-0 text-center">{icon}</span>;
}

export type SpaceNode = { id: string; slug: string; parentId: string | null; name: string; icon: string; access: string };

function Node({ node, kids, depth, all, activeId }: { node: SpaceNode; kids: SpaceNode[]; depth: number; all: SpaceNode[]; activeId: string | null }) {
  const [open, setOpen] = useState(true);
  const active = activeId === node.id;
  return (
    <li>
      <div className={`group flex h-9 items-center rounded-md text-sm transition-colors ${active ? "bg-selected font-medium text-foreground" : "text-muted-foreground hover:bg-selected hover:text-foreground"}`} style={{ paddingLeft: 2 + depth * 8 }}>
        <button aria-label={open ? "Collapse" : "Expand"} aria-expanded={open} onClick={() => setOpen(!open)} className={`grid size-5 place-items-center rounded ${kids.length ? "" : "invisible"}`}>
          <ChevronRight className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
        </button>
        <Link href={`/w/${node.slug}/s/${node.id}`} className="flex min-w-0 flex-1 items-center gap-2.5 pr-2">
          <SpaceIcon icon={node.icon} access={node.access} />
          <span className="truncate">{node.name}</span>
          {node.access === "admins" ? <ShieldCheck className="ml-auto size-3 shrink-0" aria-label="Admins only" /> : node.access === "private" && node.icon && node.icon !== "📁" ? <Lock className="ml-auto size-3 shrink-0" aria-label="Private" /> : null}
        </Link>
      </div>
      {open && kids.length > 0 && (
        <ul className="ml-3.5 border-l border-border">{kids.map((k) => <Node key={k.id} node={k} kids={all.filter((x) => x.parentId === k.id)} depth={depth + 1} all={all} activeId={activeId} />)}</ul>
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
    <div className="mt-4">
      <div className="flex items-center justify-between px-2 pb-1">
        <p className="section-label">My spaces</p>
        {canCreate && <Link href={`/w/${slug}/spaces/new`} aria-label="Create a space" title="Create a space" className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-selected hover:text-foreground"><Plus className="size-3.5" aria-hidden /></Link>}
      </div>
      {roots.length === 0 ? <p className="px-2.5 py-1 text-xs text-subtle-foreground">No spaces yet</p> : (
        <ul>{roots.map((s) => <Node key={s.id} node={s} kids={spaces.filter((x) => x.parentId === s.id)} depth={0} all={spaces} activeId={activeId} />)}</ul>
      )}
    </div>
  );
}
