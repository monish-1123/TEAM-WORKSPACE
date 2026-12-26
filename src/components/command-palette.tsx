"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarCheck, CheckSquare, FileText, Keyboard, Monitor, Moon, Plus, Search, Settings, Sun, Users } from "lucide-react";
import { useTheme } from "next-themes";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "./ui/command";
import { mainNav, workspaceNav } from "@/lib/nav";
import { PERSONAL } from "@/lib/workspaces-client";
import { searchAll, type SearchHit } from "@/app/(app)/search-actions";

const RECENT_KEY = "tw-recent";
type Recent = { href: string; label: string };

function readRecent(): Recent[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
}

export function CommandPalette({ open, onOpenChange, canCreate, slug, wsName, onShortcuts }: { open: boolean; onOpenChange: (o: boolean) => void; canCreate: boolean; slug: string; wsName: string; onShortcuts: () => void }) {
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

  // the current team first; the name of the place tells its tasks and pages from your own
  const places = [...(slug === PERSONAL ? [] : [[slug, wsName]]), [PERSONAL, "Personal space"]];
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
              return <CommandItem key={`${h.kind}-${h.id}`} value={`${h.title} ${h.kind} ${h.id}`} onSelect={() => go(h.href, h.title)}><Icon /> {h.title}{h.place && <span className="truncate text-muted-foreground">{h.place}</span>}<CommandShortcut className="capitalize">{h.kind}</CommandShortcut></CommandItem>;
            })}
          </CommandGroup>
        )}
        {q.trim() === "" && recent.length > 0 && (
          <CommandGroup heading="Recent">
            {recent.map((r) => <CommandItem key={r.href} value={`recent ${r.label}`} onSelect={() => go(r.href, r.label)}><Search /> {r.label}</CommandItem>)}
          </CommandGroup>
        )}
        <CommandGroup heading="Quick actions">
          {places.flatMap(([s, place]) => [["New task", "tasks"], ["New page", "pages"]].map(([label, kind]) => (kind === "pages" || s === PERSONAL || canCreate) && (
            <CommandItem key={s + kind} value={`${label} ${place} ${s}`} onSelect={() => go(`/w/${s}/${kind}/new`, `${label} in ${place}`)}><Plus /> {label}<span className="text-muted-foreground">{place}</span>{kind === "tasks" && s === slug && <CommandShortcut>C</CommandShortcut>}</CommandItem>
          )))}
          <CommandItem onSelect={() => go("/my-day", "My day")}><CalendarCheck /> Open my day</CommandItem>
          <CommandItem onSelect={() => go("/settings", "Settings")}><Settings /> Open settings</CommandItem>
          <CommandItem onSelect={() => run(onShortcuts)}><Keyboard /> Keyboard shortcuts<CommandShortcut>?</CommandShortcut></CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Go to">
          {mainNav.map((n) => (
            <CommandItem key={n.href} onSelect={() => go(n.href, n.label)}><n.icon /> {n.label}{n.keys && <CommandShortcut>{n.keys}</CommandShortcut>}</CommandItem>
          ))}
          {places.flatMap(([s, place]) => workspaceNav(s).map((n) => (
            <CommandItem key={n.href} value={`${n.label} ${place} ${s}`} onSelect={() => go(n.href, `${n.label} in ${place}`)}><n.icon /> {n.label}<span className="text-muted-foreground">{place}</span>{s === slug && n.keys && <CommandShortcut>{n.keys}</CommandShortcut>}</CommandItem>
          )))}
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
