"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CalendarCheck, CheckSquare, Check, FilePlus, LayoutDashboard, Menu, PanelLeft, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Kbd } from "./kbd";
import { NavLinks } from "./nav-links";
// cmdk + search code load as separate chunks, off the first paint
const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });
const ShortcutsDialog = dynamic(() => import("./shortcuts-dialog").then((m) => m.ShortcutsDialog), { ssr: false });
import { NotificationBell, useUnreadCount } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "./ui/drawer";
import { UserMenu } from "./user-menu";
import { SpacesTree, type SpaceNode } from "./spaces-tree";
import { WorkspaceRail, type RailWorkspace } from "./workspace-rail";
import { workspaceGroups } from "@/lib/nav";
import { hasRole } from "@/lib/workspaces-client";

type Props = { name: string; email: string | null; avatarUrl: string | null; isAdmin: boolean; workspaces?: (RailWorkspace & { role: string })[]; spaces?: SpaceNode[]; children: React.ReactNode };

const COLLAPSE_KEY = "tw-sidebar-collapsed";
const subscribe = (cb: () => void) => { window.addEventListener("tw-pref", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("tw-pref", cb); window.removeEventListener("storage", cb); }; };

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 whitespace-nowrap rounded-md px-1.5 py-1 text-sm font-semibold">
      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>
      {!collapsed && "Team Workspace"}
    </Link>
  );
}

export function AppShell({ name, email, avatarUrl, isAdmin, workspaces = [], spaces = [], children }: Props) {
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
  const searchButton = (c: boolean) => (
    <button onClick={() => setPaletteOpen(true)} aria-label="Search" title={c ? "Search (Ctrl K)" : undefined}
      className={`flex h-[31px] w-full shrink-0 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:bg-selected ${c ? "justify-center px-0" : ""}`}>
      <Search className="size-4" strokeWidth={1.75} aria-hidden />
      {!c && <><span className="flex-1 text-left">Search</span><Kbd>Ctrl K</Kbd></>}
    </button>
  );

  const mobileTabs = [
    { href: `/w/${activeSlug}/dashboard`, label: "Home", icon: LayoutDashboard },
    { href: `/w/${activeSlug}/tasks`, label: "Tasks", icon: CheckSquare },
    { href: "/my-day", label: "My day", icon: CalendarCheck },
  ];

  return (
    <div data-shell className="flex h-dvh overflow-hidden bg-background">
      {workspaces.length > 0 && <WorkspaceRail workspaces={workspaces} />}
      <aside className={`hidden shrink-0 flex-col gap-3 border-r border-border bg-sidebar p-2 md:flex ${collapsed ? "w-[68px]" : "w-[var(--sidebar-width)]"}`}>
        <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : ""}`}>
          <button onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title="Toggle sidebar ["
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-selected hover:text-foreground">
            <PanelLeft className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
          <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : "ml-auto"}`}>
            <NotificationBell count={unread} />
            {activeWs && activeWs.role !== "viewer" && (
              <Link href={`/w/${activeSlug}/pages/new`} aria-label="New page" title="New page" className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-selected hover:text-foreground">
                <FilePlus className="size-4" strokeWidth={1.75} aria-hidden />
              </Link>
            )}
          </div>
        </div>
        {currentWs ? (
          !collapsed && (
            <div className="flex min-w-0 items-center gap-2 px-2" title={currentWs.name}>
              <span className="truncate text-sm font-semibold">{currentWs.name}</span>
              <span className="shrink-0 rounded-sm bg-tag-grey px-1.5 text-xs capitalize text-tag-grey-fg">{currentWs.role}</span>
            </div>
          )
        ) : <div className={collapsed ? "flex justify-center" : ""}><Brand collapsed={collapsed} /></div>}
        {searchButton(collapsed)}
        <div className="flex-1 overflow-y-auto"><NavLinks collapsed={collapsed} groups={groups} />{!collapsed && activeWs && <SpacesTree slug={activeSlug} spaces={spaces.filter((s) => s.slug === activeSlug)} canCreate={activeWs.role !== "viewer"} />}</div>
        <UserMenu name={name} email={email} avatarUrl={avatarUrl} isAdmin={isAdmin} collapsed={collapsed} onShortcuts={openHelp} />
      </aside>

      {/* `relative`: PageHeader pins its breadcrumb into the top bar of this box */}
      <div className="relative flex min-w-0 flex-1 flex-col bg-background">
        <header className="flex h-[var(--topbar-height)] shrink-0 items-center justify-between gap-3 px-3">
          <div className="md:hidden"><Brand /></div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setPaletteOpen(true)} aria-label="Search" className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"><Search className="size-4" strokeWidth={1.75} /></button>
            <div className="md:hidden"><NotificationBell count={unread} /></div>
            <ThemeToggle />
          </div>
        </header>
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-4 md:px-12 md:pb-12 md:pt-8 lg:px-24">
          <div className="max-w-[1200px]">{children}</div>
        </main>
      </div>

      <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {mobileTabs.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "text-primary" : "text-muted-foreground"}`}>
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />{label}
            </Link>
          );
        })}
        <button onClick={() => setPaletteOpen(true)} className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground"><Search className="size-5" strokeWidth={1.75} aria-hidden />Search</button>
        <button onClick={() => setMenuOpen(true)} className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-muted-foreground"><Menu className="size-5" strokeWidth={1.75} aria-hidden />Menu</button>
      </nav>

      <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
        <DrawerContent>
          <DrawerTitle className="sr-only">Menu</DrawerTitle>
          <DrawerDescription className="sr-only">Navigate Team Workspace</DrawerDescription>
          <div className="space-y-4 p-4">
            <NavLinks idPrefix="m" groups={groups} onNavigate={() => setMenuOpen(false)} />
            <div className="border-t border-border pt-3">
              <UserMenu name={name} email={email} avatarUrl={avatarUrl} isAdmin={isAdmin} onShortcuts={() => { setMenuOpen(false); openHelp(); }} />
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} canCreate={canCreate} slug={activeSlug} onShortcuts={openHelp} />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
