"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { softSpring } from "@/lib/motion";
import { viewTab } from "./ui";

// The active pill is one shared element that glides to whichever tab becomes active.
const Pill = ({ group }: { group: string }) => <motion.span layoutId={`vt-${group}`} transition={softSpring} className="absolute inset-0 -z-10 rounded-full bg-view-tab" />;

export function ViewTabLink({ group, active, href, children }: { group: string; active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`${viewTab(active)} isolate`}>
      {active && <Pill group={group} />}{children}
    </Link>
  );
}

export function ViewTabButton({ group, active, onClick, children }: { group: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="tab" aria-selected={active} onClick={onClick} className={`${viewTab(active)} isolate`}>
      {active && <Pill group={group} />}{children}
    </button>
  );
}
