"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { spring } from "@/lib/motion";
import { WorkspaceIcon } from "./workspace-icon";

export type RailWorkspace = { slug: string; name: string; icon: string; color: string; isHome: boolean; canCreateTasks?: boolean };

/** Discord-style column of workspace tiles. The home workspace keeps the existing top-level routes. */
export function WorkspaceRail({ workspaces }: { workspaces: RailWorkspace[] }) {
  const pathname = usePathname();
  const current = /^\/w\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const items = workspaces.map((w) => ({ ...w, href: `/w/${w.slug}`, active: current ? current === w.slug : w.isHome && !pathname.startsWith("/workspaces") }));
  return (
    <nav aria-label="Workspaces" className="sticky top-0 hidden h-screen w-16 shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-border bg-sidebar py-3 md:flex">
      {items.map((w) => (
        <Link key={w.slug} href={w.href} title={w.name} aria-label={w.name} aria-current={w.active ? "page" : undefined} className="group relative grid h-11 w-full place-items-center">
          {w.active && <motion.span layoutId="rail-pill" transition={spring} className="absolute left-0 h-8 w-1 rounded-r-full bg-foreground" />}
          <WorkspaceIcon name={w.name} icon={w.icon} color={w.color} size={40} className={`transition-all duration-150 group-hover:rounded-[14px] ${w.active ? "rounded-[14px]!" : ""}`} />
        </Link>
      ))}
      <Link href="/workspaces/new" title="Create a workspace" aria-label="Create a workspace"
        className="mt-1 grid size-10 place-items-center rounded-[14px] border border-dashed border-border-strong text-muted-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary">
        <Plus className="size-5" strokeWidth={1.75} aria-hidden />
      </Link>
    </nav>
  );
}
