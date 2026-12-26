"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, PanelLeft, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Kbd } from "./kbd";
import { NavLinks } from "./nav-links";
// cmdk + search code load as separate chunks, off the first paint
const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });
const ShortcutsDialog = dynamic(() => import("./shortcuts-dialog").then((m) => m.ShortcutsDialog), { ssr: false });
import { NotificationBell, useUnreadCount } from "./notification-bell";
import { MemberList, type Member } from "./member-list";
import { WorkspaceIcon } from "./workspace-icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./ui/sheet";
import { UserMenu } from "./user-menu";
import { PersonalTree, WorkspaceTree, type SpaceNode } from "./spaces-tree";
import type { RailWorkspace } from "./workspace-rail";
import { isCurrent, mainNav, workspaceNav } from "@/lib/nav";
import { useLive } from "@/lib/use-live";
import { useOnline } from "@/lib/use-online";
import { remember, useRemembered } from "@/lib/use-remembered";
import { PERSONAL } from "@/lib/workspaces-client";

type Props = { userId: string; name: string; email: string | null; avatarUrl: string | null; isAdmin: boolean; workspaces?: (RailWorkspace & { role: string })[]; spaces?: SpaceNode[]; members?: Member[]; children: React.ReactNode };

const COLLAPSE_KEY = "tw-sidebar-collapsed";
const MEMBERS_KEY = "tw-members-shown";

const ROW = "flex h-[30px] shrink-0 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-selected hover:text-foreground pointer-coarse:h-10";
const ICON_BUTTON = "grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-selected hover:text-foreground pointer-coarse:size-10";

export function AppShell({ userId, name, email, avatarUrl, isAdmin, workspaces = [], spaces = [], members = [], children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const collapsed = useRemembered(COLLAPSE_KEY, false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const lastG = useRef(0);
  const unread = useUnreadCount();
  useLive();
  const mainRef = useRef<HTMLElement>(null);
  // the content area scrolls on its own, so a new page has to be sent back to the top
  useEffect(() => { mainRef.current?.scrollTo(0, 0); }, [pathname]);
  const slug = /^\/w\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const currentWs = slug ? workspaces.find((w) => w.slug === slug) : undefined;
  // pages outside a team, such as Home and the inbox, are the person's own: what is made there never lands in a team
  const activeSlug = currentWs?.slug ?? PERSONAL;
  const wsName = currentWs?.name ?? "Personal space";
  const canCreate = currentWs?.canCreateTasks ?? true;
  const membersShown = useRemembered(MEMBERS_KEY, true);
  const [membersOpen, setMembersOpen] = useState(false); // the same list on a small screen
  const online = useOnline(userId, workspaces.map((w) => w.id));
  const people = currentWs ? members.filter((m) => m.slug === currentWs.slug) : [];
  const memberList = currentWs && <MemberList slug={currentWs.slug} members={people} online={online.get(currentWs.id)} />;

  const toggleSidebar = useCallback(() => remember(COLLAPSE_KEY, !collapsed), [collapsed]);
  const toggleMembers = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) remember(MEMBERS_KEY, !membersShown);
    else setMembersOpen((o) => !o);
  }, [membersShown, setMembersOpen]);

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
        const to: Record<string, string> = { d: "/dashboard", t: `/w/${activeSlug}/tasks`, p: `/w/${activeSlug}/pages` };
        if (k === "m" && currentWs) { lastG.current = 0; toggleMembers(); }
        else if (to[k]) { lastG.current = 0; router.push(to[k]); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, toggleSidebar, toggleMembers, canCreate, activeSlug, currentWs]);

  const openHelp = () => setHelpOpen(true);
  const crumb = [...mainNav, ...workspaceNav(activeSlug, true)].find((i) => isCurrent(i.href, pathname))?.label ?? wsName;
  const inside = currentWs || slug === PERSONAL || pathname === "/my-day";
  // each group says where its things will go
  const newItems: [string, string[][]][] = [
    ...(currentWs ? [[currentWs.name, [
      ...(canCreate ? [["New task", `/w/${activeSlug}/tasks/new`]] : []),
      ...(currentWs.role !== "viewer" ? [["New page", `/w/${activeSlug}/pages/new`], ["New table", `/w/${activeSlug}/t/new`]] : []),
      ...(currentWs.canCreateSpaces ? [["New space", `/w/${activeSlug}/spaces/new`]] : []),
    ]] as [string, string[][]]] : []),
    ["Personal space", [["New task", `/w/${PERSONAL}/tasks/new`], ["New page", `/w/${PERSONAL}/pages/new`], ["New table", `/w/${PERSONAL}/t/new`]]],
  ];

  const sidebar = (mini: boolean, mobile = false) => (
    <div className="flex h-full flex-col gap-px p-2" onClick={mobile ? (e) => { if ((e.target as HTMLElement).closest("a")) setMenuOpen(false); } : undefined}>
      <div className={`mb-1 flex items-center gap-1 ${mini ? "flex-col" : ""} ${mobile ? "pr-9" : ""}`}>
        <Link href="/dashboard" aria-label={`${wsName} – Team Workspace home`} title={wsName} className={`flex h-8 min-w-0 items-center gap-2 rounded-md text-sm font-medium hover:bg-selected ${mini ? "w-8 justify-center" : "flex-1 px-2"}`}>
          <WorkspaceIcon name={wsName} icon={currentWs?.icon} color={currentWs?.color ?? "var(--primary)"} size={20} />
          {!mini && <span className="truncate">{wsName}</span>}
        </Link>
        {!mobile && <button onClick={toggleSidebar} aria-label={mini ? "Expand sidebar" : "Collapse sidebar"} title="Toggle sidebar [" className={ICON_BUTTON}><PanelLeft className="size-4" strokeWidth={1.5} aria-hidden /></button>}
      </div>
      <button onClick={() => { setMenuOpen(false); setPaletteOpen(true); }} aria-label="Search" className={`${ROW} ${mini ? "justify-center px-0" : ""}`}>
        <Search className="size-4" strokeWidth={1.5} aria-hidden />{!mini && <><span className="flex-1 text-left">Search</span><Kbd>Ctrl K</Kbd></>}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="New" className={`${ROW} ${mini ? "justify-center px-0" : ""}`}>
          <Plus className="size-4" strokeWidth={1.5} aria-hidden />{!mini && "New"}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-52">
          {newItems.map(([place, items]) => items.length > 0 && (
            <DropdownMenuGroup key={place}>
              <DropdownMenuLabel className="truncate">{place}</DropdownMenuLabel>
              {items.map(([label, href]) => <DropdownMenuItem key={href} render={<Link href={href} />} onClick={() => setMenuOpen(false)}>{label}</DropdownMenuItem>)}
            </DropdownMenuGroup>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/workspaces/new" />} onClick={() => setMenuOpen(false)}>New workspace</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="mt-3 min-h-0 flex-1 space-y-4 overflow-y-auto">
        <NavLinks idPrefix={mobile ? "m" : "d"} collapsed={mini} items={mini ? [...mainNav, ...workspaceNav(PERSONAL)] : mainNav} />
        {!mini && <nav aria-label="Personal"><PersonalTree /></nav>}
        <nav aria-label="Team projects" className="flex flex-col gap-px">
          {!mini && <div className="flex items-center justify-between pl-2"><p className="section-label">Team projects</p><Link href="/workspaces/new" aria-label="Create a workspace" className={ICON_BUTTON}><Plus className="size-3.5" aria-hidden /></Link></div>}
          {!mini ? <WorkspaceTree workspaces={workspaces} spaces={spaces} openSlug={activeSlug} /> : workspaces.map((w) => (
            <Link key={w.slug} href={`/w/${w.slug}`} title={w.name} aria-label={w.name} aria-current={slug === w.slug ? "page" : undefined} className={`${ROW} justify-center px-0 ${slug === w.slug ? "bg-selected" : ""}`}>
              <WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={18} />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background [--topbar-height:45px]">
      <aside className={`hidden shrink-0 border-r border-border bg-sidebar md:block ${collapsed ? "w-[52px]" : "w-60"}`}>{sidebar(collapsed)}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[var(--topbar-height)] shrink-0 items-center gap-2 px-3">
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className={`${ICON_BUTTON} md:hidden`}><Menu className="size-4" strokeWidth={1.5} aria-hidden /></button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
            {inside && crumb !== wsName && <><Link href={`/w/${activeSlug}`} className="truncate rounded-md px-1.5 py-0.5 text-muted-foreground hover:bg-selected hover:text-foreground max-sm:hidden">{wsName}</Link><span className="text-subtle-foreground max-sm:hidden" aria-hidden>/</span></>}
            <span className="truncate px-1.5">{crumb}</span>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {memberList && <button onClick={toggleMembers} aria-label={`Show or hide ${people.length} members`} title="Members G M" className={ICON_BUTTON}><Users className="size-4" strokeWidth={1.5} aria-hidden /></button>}
            <button onClick={() => setPaletteOpen(true)} aria-label="Search" className={ICON_BUTTON}><Search className="size-4" strokeWidth={1.5} aria-hidden /></button>
            <NotificationBell count={unread} />
            <UserMenu name={name} email={email} avatarUrl={avatarUrl} isAdmin={isAdmin} collapsed onShortcuts={openHelp} />
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          <main ref={mainRef} className="min-w-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
            <div className="page-in mx-auto max-w-[1200px]">{children}</div>
          </main>
          {memberList && membersShown && <aside aria-label="Members" className="hidden w-56 shrink-0 overflow-y-auto border-l border-border bg-sidebar p-2 pt-4 lg:block">{memberList}</aside>}
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[260px] bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navigation</SheetDescription>
          {sidebar(false, true)}
        </SheetContent>
      </Sheet>

      <Sheet open={membersOpen && !!memberList} onOpenChange={setMembersOpen}>
        <SheetContent side="right" className="w-[260px] overflow-y-auto bg-sidebar p-2 pt-4" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setMembersOpen(false); }}>
          <SheetTitle className="px-2">Members</SheetTitle>
          <SheetDescription className="sr-only">Everyone in this workspace</SheetDescription>
          {memberList}
        </SheetContent>
      </Sheet>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} canCreate={canCreate} slug={activeSlug} wsName={wsName} onShortcuts={openHelp} />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
