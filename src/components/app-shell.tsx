"use client";

import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { NavLinks } from "./nav-links";

type Props = { name: string; avatarUrl: string | null; isAdmin: boolean; children: React.ReactNode };

export function AppShell({ name, avatarUrl, isAdmin, children }: Props) {
  const [open, setOpen] = useState(false);
  const sidebar = (
    <div className="flex h-full flex-col gap-6 p-4">
      <span className="px-3 text-lg font-semibold tracking-tight">Team Workspace</span>
      <NavLinks isAdmin={isAdmin} onNavigate={() => setOpen(false)} />
      <div className="mt-auto flex items-center gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {avatarUrl ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-8 rounded-full" /> : (
          <span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-700">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
        <form action="/auth/signout" method="post">
          <button type="submit" aria-label="Sign out" className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <LogOut className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white md:block dark:border-zinc-800 dark:bg-zinc-900">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white dark:bg-zinc-900">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <span className="font-semibold">Team Workspace</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
