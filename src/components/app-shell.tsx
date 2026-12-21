"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, LogOut, Menu, X } from "lucide-react";
import { NavLinks } from "./nav-links";

type Props = { name: string; avatarUrl: string | null; isAdmin: boolean; children: React.ReactNode };

export function AppShell({ name, avatarUrl, isAdmin, children }: Props) {
  const [open, setOpen] = useState(false);
  const sidebar = (idPrefix: string) => (
    <div className="flex h-full flex-col gap-6 p-4">
      <span className="flex items-center gap-2 px-2.5 pt-1 text-[15px] font-medium tracking-tight"><span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>Team Workspace</span>
      <NavLinks isAdmin={isAdmin} idPrefix={idPrefix} onNavigate={() => setOpen(false)} />
      <div className="mt-auto flex items-center gap-3 border-t border-line pt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-8 rounded-full" /> : (
          <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-sm font-medium text-primary">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
        <form action="/auth/signout" method="post">
          <button type="submit" aria-label="Sign out" className="rounded-lg p-2 text-ink-3 transition-colors hover:bg-sunken hover:text-ink">
            <LogOut className="size-4" strokeWidth={1.5} />
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-canvas md:block">
        {sidebar("d")}
      </aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 md:hidden">
            <motion.div
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-64 border-r border-line bg-canvas"
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 40 }}
            >
              {sidebar("m")}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-line bg-canvas/80 px-4 backdrop-blur md:hidden">
          <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} className="rounded-lg p-2 hover:bg-sunken">
            {open ? <X className="size-5" strokeWidth={1.5} /> : <Menu className="size-5" strokeWidth={1.5} />}
          </button>
          <span className="font-medium">Team Workspace</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:px-10 md:py-9 [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-normal [&_h1]:tracking-normal">{children}</main>
      </div>
    </div>
  );
}
