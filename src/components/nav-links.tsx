"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { navGroups as defaultGroups, type NavGroup } from "@/lib/nav";
import { spring } from "@/lib/motion";

export function NavLinks({ onNavigate, idPrefix = "d", collapsed = false, groups = defaultGroups }: { onNavigate?: () => void; idPrefix?: string; collapsed?: boolean; groups?: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-4" aria-label="Main">
      {groups.map((g) => (
        <div key={g.label} className="flex flex-col gap-px">
          {!collapsed && <p className="px-2 pb-1 text-xs font-medium text-subtle-foreground">{g.label}</p>}
          {g.items.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (!/^\/w\/[^/]+$/.test(href) && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                aria-label={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-[var(--row-nav)] pointer-coarse:h-10 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 ${collapsed ? "justify-center px-0" : ""} ${
                  active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-selected hover:text-foreground"
                }`}
              >
                {active && <motion.span layoutId={`nav-pill-${idPrefix}`} className="absolute inset-0 rounded-md bg-selected" transition={spring} />}
                <Icon className="relative size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                {!collapsed && <span className="relative">{label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
