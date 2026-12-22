import { BarChart3, CalendarDays, CheckSquare, FileText, Home, LayoutGrid, Mail, Radar, Settings, Star, Sun, Users } from "lucide-react";

export type NavItem = { href: string; label: string; icon: typeof Radar; keys?: string };
export type NavGroup = { label: string; items: NavItem[] };

export const workspaceGroups = (slug: string, canManage: boolean): NavGroup[] => [
  { label: "", items: [
    { href: `/w/${slug}/dashboard`, label: "Home", icon: Home, keys: "G D" },
    { href: "/inbox", label: "Inbox", icon: Mail },
    { href: "/upcoming", label: "Upcoming", icon: CalendarDays },
    { href: "/starred", label: "Starred", icon: Star },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
  { label: "More", items: [
    { href: "/my-day", label: "My day", icon: Sun },
    { href: `/w/${slug}/tasks`, label: "Tasks", icon: CheckSquare, keys: "G T" },
    { href: `/w/${slug}/pages`, label: "Pages", icon: FileText, keys: "G P" },
    { href: `/w/${slug}`, label: "Overview", icon: LayoutGrid },
    { href: `/w/${slug}/dashboard/team`, label: "Team overview", icon: BarChart3 },
    { href: `/w/${slug}/members`, label: "Members", icon: Users, keys: "G M" },
    { href: `/w/${slug}/radar`, label: "Conflict radar", icon: Radar },
    ...(canManage ? [{ href: `/w/${slug}/settings`, label: "Workspace settings", icon: Settings }] : []),
  ] },
];

export const navGroups = workspaceGroups("home", false);

export const shortcuts: { keys: string; what: string }[] = [
  { keys: "Ctrl K", what: "Open the command palette" },
  { keys: "/", what: "Search" },
  { keys: "C", what: "New task" },
  { keys: "G D", what: "Go to Home" },
  { keys: "G T", what: "Go to Tasks" },
  { keys: "G P", what: "Go to Pages" },
  { keys: "G M", what: "Go to Members" },
  { keys: "[", what: "Collapse or expand the sidebar" },
  { keys: "?", what: "Show this list" },
  { keys: "Esc", what: "Close dialogs and menus" },
];
