"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarCheck, CheckSquare, FileText, Keyboard, Monitor, Moon, Plus, Search, Settings, Sun, Users } from "lucide-react";
import { useTheme } from "next-themes";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "./ui/command";
import { workspaceGroups } from "@/lib/nav";
import { searchAll, type SearchHit } from "@/app/(app)/search-actions";

const RECENT_KEY = "tw-recent";
type Recent = { href: string; label: string };

function readRecent(): Recent[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}

export function CommandPalette({ open, onOpenChange, canCreate, slug, onShortcuts }: { open: boolean; onOpenChange: (o: boolean) => void; canCreate: boolean; slug: string; onShortcuts: () => void }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [, start] = useTransition();
  const seq = useRef(0);

  useEffect(() => {
    if (open) setTimeout(() => setRecent(readRecent()), 0);
  }, [open]);

  // Debounced server search; stale answers are dropped with a sequence number.
  useEffect(() => {
    const term = q.trim();
    const id = ++seq.current;
    if (term.length < 2) { setTimeout(() => id === seq.current && setHits([]), 0); return; }
    const t = setTimeout(() => start(async () => {
      const res = await searchAll(term);
      if (id === seq.current) setHits(res);
    }), 200);
    return () => clearTimeout(t);
  }, [q]);

  const go = (href: string, label: string) => {
    const next = [{ href, label }, ...readRecent().filter((r) => r.href !== href)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    onOpenChange(false);
    setQ("");
    router.push(href);
  };
  const run = (fn: () => void) => { onOpenChange(false); setQ(""); fn(); };

  const icon = { task: CheckSquare, page: FileText, member: Users } as const;

  return (
    <CommandDialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQ(""); }} title="Command palette" description="Search or run a command">
      <Command>
      <CommandInput placeholder="Search tasks, pages, people, or type a command" value={q} onValueChange={setQ} />
      <CommandList>
        <CommandEmpty>Nothing found.</CommandEmpty>
        {hits.length > 0 && (
          <CommandGroup heading="Results">
            {hits.map((h) => {
              const Icon = icon[h.kind];
              return <CommandItem key={`${h.kind}-${h.id}`} value={`${h.title} ${h.kind} ${h.id}`} onSelect={() => go(h.href, h.title)}><Icon /> {h.title}<CommandShortcut className="capitalize">{h.kind}</CommandShortcut></CommandItem>;
            })}
          </CommandGroup>
        )}
        {q.trim() === "" && recent.length > 0 && (
          <CommandGroup heading="Recent">
            {recent.map((r) => <CommandItem key={r.href} value={`recent ${r.label}`} onSelect={() => go(r.href, r.label)}><Search /> {r.label}</CommandItem>)}
          </CommandGroup>
        )}
        <CommandGroup heading="Quick actions">
          {canCreate && <CommandItem onSelect={() => go(`/w/${slug}/tasks/new`, "New task")}><Plus /> New task<CommandShortcut>C</CommandShortcut></CommandItem>}
          <CommandItem onSelect={() => go(`/w/${slug}/pages/new`, "New page")}><Plus /> New page</CommandItem>
          <CommandItem onSelect={() => go("/my-day", "My day")}><CalendarCheck /> Open my day</CommandItem>
          <CommandItem onSelect={() => go("/settings", "Settings")}><Settings /> Open settings</CommandItem>
          <CommandItem onSelect={() => run(onShortcuts)}><Keyboard /> Keyboard shortcuts<CommandShortcut>?</CommandShortcut></CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Go to">
          {workspaceGroups(slug, false).flatMap((g) => g.items).map((n) => (
            <CommandItem key={n.href} onSelect={() => go(n.href, n.label)}><n.icon /> {n.label}{n.keys && <CommandShortcut>{n.keys}</CommandShortcut>}</CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Theme">
          <CommandItem onSelect={() => run(() => setTheme("light"))}><Sun /> Light</CommandItem>
          <CommandItem onSelect={() => run(() => setTheme("dark"))}><Moon /> Dark</CommandItem>
          <CommandItem onSelect={() => run(() => setTheme("system"))}><Monitor /> System</CommandItem>
        </CommandGroup>
      </CommandList>
      </Command>
    </CommandDialog>
  );
}
