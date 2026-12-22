import { CalendarCheck, CheckSquare, FileText, Home, LayoutDashboard, Radar, Settings, Users } from "lucide-react";

export type NavItem = { href: string; label: string; icon: typeof Radar; keys?: string };
export type NavGroup = { label: string; items: NavItem[] };

export const workspaceGroups = (slug: string, canManage: boolean): NavGroup[] => [
  { label: "Personal", items: [{ href: "/my-day", label: "My day", icon: CalendarCheck }] },
  {
    label: "Workspace",
    items: [
      { href: `/w/${slug}`, label: "Overview", icon: Home },
      { href: `/w/${slug}/dashboard`, label: "Dashboard", icon: LayoutDashboard, keys: "G D" },
      { href: `/w/${slug}/tasks`, label: "Tasks", icon: CheckSquare, keys: "G T" },
      { href: `/w/${slug}/pages`, label: "Pages", icon: FileText, keys: "G P" },
      { href: `/w/${slug}/members`, label: "Members", icon: Users, keys: "G M" },
      { href: `/w/${slug}/radar`, label: "Conflict radar", icon: Radar },
      ...(canManage ? [{ href: `/w/${slug}/settings`, label: "Settings", icon: Settings }] : []),
    ],
  },
];

export const navGroups = workspaceGroups("home", false);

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
