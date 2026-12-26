import { CalendarDays, CheckSquare, FileText, Home, LayoutGrid, Mail, Settings, Star, Sun } from "lucide-react";
import { PERSONAL } from "@/lib/workspaces-client";

export type NavItem = { href: string; label: string; icon: typeof Home; keys?: string };

/** The top of the sidebar: your own things and your teams' together. */
export const mainNav: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: Home, keys: "G D" },
  { href: "/inbox", label: "Inbox", icon: Mail },
  { href: "/upcoming", label: "Upcoming", icon: CalendarDays },
  { href: "/starred", label: "Starred", icon: Star },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** What unfolds under one workspace, before its spaces. */
export const workspaceNav = (slug: string, canManage = false): NavItem[] => {
  const work: NavItem[] = [
    { href: `/w/${slug}/tasks`, label: "Tasks", icon: CheckSquare, keys: "G T" },
    { href: `/w/${slug}/pages`, label: "Pages", icon: FileText, keys: "G P" },
  ];
  if (slug === PERSONAL) return [{ href: "/my-day", label: "My day", icon: Sun }, ...work, { href: `/w/${slug}`, label: "Overview", icon: LayoutGrid }];
  return canManage ? [...work, { href: `/w/${slug}/settings`, label: "Workspace settings", icon: Settings }] : work;
};

/** Whether `href` is the page someone is on, or the parent of it. A workspace's own page is the parent of nothing. */
export const isCurrent = (href: string, pathname: string) => pathname === href || (!/^\/w\/[^/]+$/.test(href) && pathname.startsWith(href + "/"));

export const shortcuts: { keys: string; what: string }[] = [
  { keys: "Ctrl K", what: "Open the command palette" },
  { keys: "/", what: "Search" },
  { keys: "C", what: "New task" },
  { keys: "G D", what: "Go to Home" },
  { keys: "G T", what: "Go to Tasks" },
  { keys: "G P", what: "Go to Pages" },
  { keys: "G M", what: "Show or hide the members of a team" },
  { keys: "[", what: "Collapse or expand the sidebar" },
  { keys: "?", what: "Show this list" },
  { keys: "Esc", what: "Close dialogs and menus" },
];
