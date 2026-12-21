"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, CheckSquare, FileText, LayoutDashboard, Radar, Settings, Shield, Users } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-day", label: "My day", icon: CalendarCheck },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/members", label: "Members", icon: Users },
  { href: "/pages", label: "Pages", icon: FileText },
  { href: "/radar", label: "Conflict radar", icon: Radar },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/admin", label: "Admin", icon: Shield, admin: true },
];

export function NavLinks({ isAdmin, onNavigate }: { isAdmin: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {links.filter((l) => !l.admin || isAdmin).map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ${
              active
                ? "bg-sunken font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)]"
                : "text-ink-2 hover:bg-sunken hover:text-ink"
            }`}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
