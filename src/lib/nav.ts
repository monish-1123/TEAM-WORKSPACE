import { CalendarCheck, CheckSquare, FileText, Home, LayoutDashboard, Radar, Settings, Users } from "lucide-react";

export type NavItem = { href: string; label: string; icon: typeof Radar; keys?: string };
export type NavGroup = { label: string; items: NavItem[] };

// Until workspaces land (R4) these point at the existing routes.
export const navGroups: NavGroup[] = [
  { label: "Personal", items: [{ href: "/my-day", label: "My day", icon: CalendarCheck }] },
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, keys: "G D" },
      { href: "/tasks", label: "Tasks", icon: CheckSquare, keys: "G T" },
      { href: "/pages", label: "Pages", icon: FileText, keys: "G P" },
      { href: "/members", label: "Members", icon: Users, keys: "G M" },
      { href: "/radar", label: "Conflict radar", icon: Radar },
    ],
  },
];

// Sidebar for a workspace other than the home one (its tasks, pages and members arrive in the next R4 steps).
export const workspaceGroups = (slug: string, canManage: boolean): NavGroup[] => [
  { label: "Personal", items: [{ href: "/my-day", label: "My day", icon: CalendarCheck }] },
  {
    label: "Workspace",
    items: [
      { href: `/w/${slug}`, label: "Overview", icon: Home },
      ...(canManage ? [{ href: `/w/${slug}/settings`, label: "Settings", icon: Settings }] : []),
    ],
  },
];

export const shortcuts: { keys: string; what: string }[] = [
  { keys: "Ctrl K", what: "Open the command palette" },
  { keys: "/", what: "Search" },
  { keys: "C", what: "New task" },
  { keys: "G D", what: "Go to Dashboard" },
  { keys: "G T", what: "Go to Tasks" },
  { keys: "G P", what: "Go to Pages" },
  { keys: "G M", what: "Go to Members" },
  { keys: "[", what: "Collapse or expand the sidebar" },
  { keys: "?", what: "Show this list" },
  { keys: "Esc", what: "Close dialogs and menus" },
];
