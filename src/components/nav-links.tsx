"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { isCurrent, type NavItem } from "@/lib/nav";
import { spring } from "@/lib/motion";

export function NavLinks({ items, idPrefix, collapsed }: { items: NavItem[]; idPrefix: string; collapsed: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-px" aria-label="Main">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isCurrent(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            aria-current={active ? "page" : undefined}
            className={`relative flex h-[30px] pointer-coarse:h-10 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 ${collapsed ? "justify-center px-0" : ""} ${
              active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-selected hover:text-foreground"
            }`}
          >
            {active && <motion.span layoutId={`nav-pill-${idPrefix}`} className="absolute inset-0 rounded-md bg-selected" transition={spring} />}
            <Icon className="relative size-4 shrink-0" strokeWidth={1.5} aria-hidden />
            {!collapsed && <span className="relative">{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
