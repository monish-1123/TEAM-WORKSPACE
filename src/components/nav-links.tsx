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
      {groups.map((g) => {
        // the longest matching href wins, so /dashboard/team does not also light up Home
        const current = groups.flatMap((x) => x.items).map((i) => i.href).filter((h) => pathname === h || (!/^\/w\/[^/]+$/.test(h) && pathname.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0];
        const links = g.items.map(({ href, label, icon: Icon }) => {
            const active = href === current;
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                aria-label={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-9 pointer-coarse:h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-150 ${collapsed ? "justify-center px-0" : ""} ${
                  active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-selected hover:text-foreground"
                }`}
              >
                {active && <motion.span layoutId={`nav-pill-${idPrefix}`} className="absolute inset-0 rounded-md bg-selected" transition={spring} />}
                <Icon className="relative size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
                {!collapsed && <span className="relative">{label}</span>}
              </Link>
            );
        });
        // a labelled group folds away as a native disclosure
        return !g.label || collapsed ? <div key={g.label} className="flex flex-col gap-px">{links}</div> : (
          <details key={g.label} open={g.items.some((i) => i.href === current) || undefined}>
            <summary className="section-label flex h-9 cursor-pointer items-center gap-2 rounded-md px-3 hover:bg-selected">{g.label}</summary>
            <div className="mt-1 flex flex-col gap-px">{links}</div>
          </details>
        );
      })}
    </nav>
  );
}
