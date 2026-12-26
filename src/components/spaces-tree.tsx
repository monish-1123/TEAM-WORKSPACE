"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronRight, Folder, Leaf, Lock, Plus, ShieldCheck, User } from "lucide-react";
import { colorOf } from "@/lib/colors";
import { isCurrent, workspaceNav, type NavItem } from "@/lib/nav";
import { remember, useRemembered } from "@/lib/use-remembered";
import { hasRole, PERSONAL } from "@/lib/workspaces-client";
import { WorkspaceIcon } from "./workspace-icon";
import type { RailWorkspace } from "./workspace-rail";

const ICONS: Record<string, typeof Folder> = { "📖": BookOpen, "📚": BookOpen, "🌿": Leaf, "🍃": Leaf, "🧬": Leaf, "👤": User };

function SpaceIcon({ name, color, icon, access }: SpaceNode) {
  const Icon = ICONS[icon] ?? (access === "private" ? Lock : Folder);
  return <span style={{ background: colorOf(name, color) }} className="grid size-[18px] shrink-0 place-items-center rounded-[5px] text-on-color" aria-hidden><Icon className="size-3" strokeWidth={2} /></span>;
}

export type SpaceNode = { id: string; slug: string; parentId: string | null; name: string; icon: string; color: string; access: string; canAdd?: boolean };

/** One row: an arrow that folds what is inside, the link itself, and a + to add a space in it. */
function Branch({ id, startOpen, active, strong = active, href, icon, name, badge, addHref, children }: {
  id: string; startOpen: boolean; active: boolean; strong?: boolean; href: string; icon: React.ReactNode; name: string; badge?: React.ReactNode; addHref?: string; children?: React.ReactNode;
}) {
  const key = `tw-open-${id}`;
  const open = useRemembered(key, startOpen);
  return (
    <li>
      <div className={`flex h-[30px] items-center rounded-md px-0.5 text-sm transition-colors pointer-coarse:h-10 ${active ? "bg-selected" : "hover:bg-selected"} ${strong ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
        <button aria-label={`${open ? "Collapse" : "Expand"} ${name}`} aria-expanded={open} onClick={() => remember(key, !open)} className={`grid size-5 shrink-0 place-items-center rounded hover:text-foreground pointer-coarse:size-8 ${children ? "" : "invisible"}`}>
          <ChevronRight className={`size-3.5 transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
        </button>
        <Link href={href} title={name} aria-current={active ? "page" : undefined} className="flex h-full min-w-0 flex-1 items-center gap-2 pr-1">
          {icon}<span className="truncate">{name}</span>{badge}
        </Link>
        {/* unfolds the row too, so the new space shows up in the list */}
        {addHref && <Link href={addHref} onClick={() => remember(key, true)} aria-label={`Add a space in ${name}`} title={`Add a space in ${name}`} className="grid size-6 shrink-0 place-items-center rounded text-subtle-foreground hover:text-foreground pointer-coarse:size-9"><Plus className="size-3.5" aria-hidden /></Link>}
      </div>
      {open && children && <ul className="ml-3 border-l border-border pl-1">{children}</ul>}
    </li>
  );
}

function Space({ node, all, activeId }: { node: SpaceNode; all: SpaceNode[]; activeId?: string }) {
  const kids = all.filter((s) => s.parentId === node.id);
  return (
    <Branch id={node.id} startOpen active={activeId === node.id} href={`/w/${node.slug}/s/${node.id}`} name={node.name} icon={<SpaceIcon {...node} />}
      badge={node.access === "admins" ? <ShieldCheck className="ml-auto size-3 shrink-0" aria-label="Admins only" /> : node.access === "private" && ICONS[node.icon] ? <Lock className="ml-auto size-3 shrink-0" aria-label="Private" /> : null}
      addHref={node.canAdd ? `/w/${node.slug}/spaces/new?parent=${node.id}` : undefined}>
      {kids.length > 0 && kids.map((k) => <Space key={k.id} node={k} all={all} activeId={activeId} />)}
    </Branch>
  );
}

function NavRow({ item: { href, label, icon: Icon }, active }: { item: NavItem; active: boolean }) {
  return (
    <li>
      <Link href={href} aria-current={active ? "page" : undefined} className={`flex h-[30px] items-center gap-2 rounded-md pl-[22px] pr-1 text-sm transition-colors pointer-coarse:h-10 pointer-coarse:pl-[34px] ${active ? "bg-selected font-medium text-foreground" : "text-muted-foreground hover:bg-selected hover:text-foreground"}`}>
        <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden /><span className="truncate">{label}</span>
      </Link>
    </li>
  );
}

/** Your own space, with nothing of any team in it. */
export function PersonalTree() {
  const pathname = usePathname();
  const items = workspaceNav(PERSONAL);
  return (
    <ul>
      <Branch id={PERSONAL} startOpen active={false} strong={items.some((i) => isCurrent(i.href, pathname))} href="/my-day" name="Personal space" icon={<User className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />}>
        {items.map((i) => <NavRow key={i.href} item={i} active={isCurrent(i.href, pathname)} />)}
      </Branch>
    </ul>
  );
}

/** Every team workspace with its tasks, pages and spaces folded under it. RLS already removed the spaces you cannot see. */
export function WorkspaceTree({ workspaces, spaces, openSlug }: { workspaces: (RailWorkspace & { role: string })[]; spaces: SpaceNode[]; openSlug: string }) {
  const pathname = usePathname();
  const [, slug, activeId] = /^\/w\/([^/]+)(?:\/s\/([^/]+))?/.exec(pathname) ?? [];
  return (
    <ul className="flex flex-col gap-px">
      {workspaces.map((w) => {
        const own = spaces.filter((s) => s.slug === w.slug);
        const roots = own.filter((s) => !own.some((p) => p.id === s.parentId));
        const items = workspaceNav(w.slug, hasRole(w.role, "admin"));
        return (
          <Branch key={w.slug} id={w.slug} startOpen={w.slug === openSlug} active={w.slug === slug && !activeId && !items.some((i) => isCurrent(i.href, pathname))} strong={w.slug === slug} href={`/w/${w.slug}`} name={w.name}
            icon={<WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={18} />} addHref={w.canCreateSpaces ? `/w/${w.slug}/spaces/new` : undefined}>
            {items.map((i) => <NavRow key={i.href} item={i} active={isCurrent(i.href, pathname)} />)}
            {roots.map((s) => <Space key={s.id} node={s} all={own} activeId={activeId} />)}
          </Branch>
        );
      })}
    </ul>
  );
}
