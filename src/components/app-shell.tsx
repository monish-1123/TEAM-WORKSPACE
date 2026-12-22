"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BarChart3, ChevronDown, ChevronRight, Code, Megaphone, Menu, PanelLeft, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Kbd } from "./kbd";
import { NavLinks } from "./nav-links";
// cmdk + search code load as separate chunks, off the first paint
const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });
const ShortcutsDialog = dynamic(() => import("./shortcuts-dialog").then((m) => m.ShortcutsDialog), { ssr: false });
import { NotificationBell, useUnreadCount } from "./notification-bell";
import { Avatar } from "./avatar";
import { Logo, Ornament } from "./marks";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet";
import { UserMenu } from "./user-menu";
import { SpacesTree, type SpaceNode } from "./spaces-tree";
import type { RailWorkspace } from "./workspace-rail";
import { workspaceGroups } from "@/lib/nav";
import { hasRole } from "@/lib/workspaces-client";

type Member = { slug: string; id: string; name: string; url: string | null };
type Props = { name: string; email: string | null; avatarUrl: string | null; isAdmin: boolean; workspaces?: (RailWorkspace & { role: string })[]; spaces?: SpaceNode[]; members?: Member[]; children: React.ReactNode };

const COLLAPSE_KEY = "tw-sidebar-collapsed";
const subscribe = (cb: () => void) => { window.addEventListener("tw-pref", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("tw-pref", cb); window.removeEventListener("storage", cb); }; };

function ProjectIcon({ name, icon }: { name: string; icon: string }) {
  if (icon) return <span aria-hidden className="w-5 shrink-0 text-center">{icon}</span>;
  const Icon = /eng|dev|code|tech/i.test(name) ? Code : /market|media/i.test(name) ? Megaphone : /product/i.test(name) ? BarChart3 : Users;
  return <Icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />;
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" aria-label="Team Workspace home" className="flex items-center gap-3 rounded-md px-1 py-1">
      <Logo className="h-11 w-8 shrink-0" />
      {!collapsed && <span className="font-display text-[22px] leading-6">Team<br />Workspace</span>}
    </Link>
  );
}

export function AppShell({ name, email, avatarUrl, isAdmin, workspaces = [], spaces = [], members = [], children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(subscribe, () => localStorage.getItem(COLLAPSE_KEY) === "1", () => false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const lastG = useRef(0);
  const unread = useUnreadCount();
  const mainRef = useRef<HTMLElement>(null);
  // the content area scrolls on its own, so a new page has to be sent back to the top
  useEffect(() => { mainRef.current?.scrollTo(0, 0); }, [pathname]);
  const slug = /^\/w\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const currentWs = slug ? workspaces.find((w) => w.slug === slug) : undefined;
  const activeWs = currentWs ?? workspaces.find((w) => w.isHome) ?? workspaces[0];
  const activeSlug = activeWs?.slug ?? "home";
  const groups = workspaceGroups(activeSlug, hasRole(activeWs?.role, "admin"));
  const canCreate = activeWs?.canCreateTasks ?? isAdmin;

  const toggleSidebar = useCallback(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event("tw-pref"));
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((o) => !o); return; }
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "/") { e.preventDefault(); setPaletteOpen(true); }
      else if (e.key === "?") setHelpOpen(true);
      else if (e.key === "[") toggleSidebar();
      else if (k === "c" && canCreate) router.push(`/w/${activeSlug}/tasks/new`);
      else if (k === "g") lastG.current = Date.now();
      else if (Date.now() - lastG.current < 1000) {
        const to: Record<string, string> = { d: `/w/${activeSlug}/dashboard`, t: `/w/${activeSlug}/tasks`, p: `/w/${activeSlug}/pages`, m: `/w/${activeSlug}/members` };
        if (to[k]) { lastG.current = 0; router.push(to[k]); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, toggleSidebar, canCreate, activeSlug]);

    const openHelp = () => setHelpOpen(true);
  const people = members.filter((m) => m.slug === activeSlug);
  const crumb = groups.flatMap((g) => g.items).sort((a, b) => b.href.length - a.href.length).find((i) => pathname === i.href || (!/^\/w\/[^/]+$/.test(i.href) && pathname.startsWith(i.href + "/")))?.label ?? activeWs?.name ?? "Home";
  const newItems = [
    ...(canCreate ? [["New task", `/w/${activeSlug}/tasks/new`]] : []),
    ...(activeWs && activeWs.role !== "viewer" ? [["New page", `/w/${activeSlug}/pages/new`], ["New table", `/w/${activeSlug}/t/new`], ["New space", `/w/${activeSlug}/spaces/new`]] : []),
    ["New workspace", "/workspaces/new"],
  ];

  const sidebar = (mini: boolean, mobile = false) => (
    <div className="flex h-full flex-col gap-4 p-4" onClick={mobile ? (e) => { if ((e.target as HTMLElement).closest("a")) setMenuOpen(false); } : undefined}>
      <Brand collapsed={mini} />
      <button onClick={() => { setMenuOpen(false); setPaletteOpen(true); }} aria-label="Search"
        className={`flex h-10 shrink-0 items-center gap-2 rounded-md border border-border bg-background text-sm text-muted-foreground hover:bg-selected ${mini ? "justify-center" : "px-3"}`}>
        <Search className="size-4" strokeWidth={1.5} aria-hidden />{!mini && <><span className="flex-1 text-left">Search spaces…</span><Kbd>Ctrl K</Kbd></>}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="New" className="flex h-11 shrink-0 items-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <span className={`flex flex-1 items-center gap-3 ${mini ? "justify-center" : "px-4"}`}><Plus className="size-4" aria-hidden />{!mini && "New"}</span>
          {!mini && <span className="grid h-full w-10 place-items-center border-l border-primary-foreground/25"><ChevronDown className="size-4" aria-hidden /></span>}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52">
          {newItems.map(([label, href]) => <DropdownMenuItem key={href} render={<Link href={href} />} onClick={() => setMenuOpen(false)}>{label}</DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
        <NavLinks idPrefix={mobile ? "m" : "d"} collapsed={mini} groups={groups} />
        {!mini && activeWs && <div className="border-t border-border pt-4"><SpacesTree slug={activeSlug} spaces={spaces.filter((s) => s.slug === activeSlug)} canCreate={activeWs.role !== "viewer"} /></div>}
        <nav aria-label="Workspaces" className="border-t border-border pt-4">
          {!mini && <div className="flex items-center justify-between px-2 pb-2"><p className="section-label">Team projects</p><Link href="/workspaces/new" aria-label="Create a workspace" className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-selected"><Plus className="size-4" strokeWidth={1.5} aria-hidden /></Link></div>}
          {workspaces.map((w) => (
            <Link key={w.slug} href={`/w/${w.slug}`} title={w.name} aria-current={slug === w.slug ? "page" : undefined} className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm hover:bg-selected ${slug === w.slug ? "font-medium" : "text-muted-foreground"} ${mini ? "justify-center px-0" : ""}`}>
              <ProjectIcon name={w.name} icon={w.icon} />{!mini && <span className="truncate">{w.name}</span>}
            </Link>
          ))}
        </nav>
      </div>
      <div className={`flex items-center gap-2 border-t border-border pt-3 text-sm text-muted-foreground ${mini ? "justify-center" : ""}`}>
        {!mini && <><Ornament className="size-6 shrink-0" /><span className="flex-1 truncate">A calmer, brighter you.</span></>}
        {!mobile && <button onClick={toggleSidebar} aria-label={mini ? "Expand sidebar" : "Collapse sidebar"} title="Toggle sidebar [" className="grid size-7 place-items-center rounded-md hover:bg-selected"><PanelLeft className="size-4" strokeWidth={1.5} aria-hidden /></button>}
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className={`hidden shrink-0 border-r border-border bg-sidebar md:block ${collapsed ? "w-[76px]" : "w-[280px]"}`}>{sidebar(collapsed)}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[var(--topbar-height)] shrink-0 items-center gap-4 border-b border-border px-4 md:px-6">
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-selected md:hidden"><Menu className="size-5" strokeWidth={1.5} aria-hidden /></button>
          <div className="flex min-w-0 items-center gap-4"><Ornament className="size-6 shrink-0 max-sm:hidden" /><span className="truncate">{crumb}</span><ChevronRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden /></div>
          <button onClick={() => setPaletteOpen(true)} className="mx-auto hidden h-11 w-full max-w-xl items-center gap-3 rounded-md border border-border bg-background px-4 text-sm text-muted-foreground hover:bg-accent lg:flex">
            <Search className="size-4" strokeWidth={1.5} aria-hidden /><span className="flex-1 text-left">Search across your work…</span><Kbd>Ctrl K</Kbd>
          </button>
          <div className="ml-auto flex items-center gap-3">
            {people.length > 0 && (
              <Link href={`/w/${activeSlug}/members`} aria-label={`${people.length} members`} className="hidden items-center rounded-full border border-border p-1 xl:flex">
                {people.slice(0, 3).map((m, i) => <span key={m.id} className={`rounded-full ring-2 ring-background ${i ? "-ml-2" : ""}`}><Avatar name={m.name} url={m.url} size={32} /></span>)}
                {people.length > 3 && <span className="px-2 text-xs text-muted-foreground">+{people.length - 3}</span>}
              </Link>
            )}
            <button onClick={() => setPaletteOpen(true)} aria-label="Search" className="rounded-md p-2 text-muted-foreground hover:bg-accent lg:hidden"><Search className="size-5" strokeWidth={1.5} /></button>
            <span className="h-8 w-px bg-border max-sm:hidden" aria-hidden />
            <NotificationBell count={unread} />
            <span className="h-8 w-px bg-border max-sm:hidden" aria-hidden />
            <UserMenu name={name} email={email} avatarUrl={avatarUrl} isAdmin={isAdmin} collapsed onShortcuts={openHelp} />
          </div>
        </header>
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <div className="mx-auto max-w-[1200px]">{children}</div>
        </main>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[280px] bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navigation</SheetDescription>
          {sidebar(false, true)}
        </SheetContent>
      </Sheet>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} canCreate={canCreate} slug={activeSlug} onShortcuts={openHelp} />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
