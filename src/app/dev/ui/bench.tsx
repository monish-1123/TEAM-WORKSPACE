"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { AvatarStack } from "@/components/avatar-stack";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { InlineEdit } from "@/components/inline-edit";
import { Kbd } from "@/components/kbd";
import { LabelChip } from "@/components/label-chip";
import { PageHeader } from "@/components/page-header";
import { PriorityBadge } from "@/components/priority-badge";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressRing } from "@/components/progress-ring";
import { RelativeTime } from "@/components/relative-time";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const accents = ["emerald", "indigo", "blue", "violet", "rose", "orange", "graphite"];
const people = ["Aditi Rao", "Rohan Das", "Meera Iyer", "Karthik S", "Sana Khan", "Dev Patel"].map((name) => ({ name, url: null }));

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border py-6">
      <h2 className="font-mono text-xs uppercase tracking-wide text-subtle-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function Bench() {
  const [confirm, setConfirm] = useState(false);
  const [title, setTitle] = useState("Hackathon landing page");
  return (
    <div className="mx-auto max-w-4xl p-6">
      <PageHeader crumbs={[{ label: "Dev", href: "/dev/ui" }, { label: "UI bench" }]} title="UI bench" count={24} description="Every component in every state. Flip the theme and accent to check both."
        actions={<><ThemeToggle /><Button size="sm"><Plus /> New task <Kbd>C</Kbd></Button></>} />

      <Block title="Accent (sets data-accent on html)">
        <div className="flex flex-wrap gap-2">
          {accents.map((a) => (
            <Button key={a} size="sm" variant="outline" onClick={() => (a === "emerald" ? document.documentElement.removeAttribute("data-accent") : document.documentElement.setAttribute("data-accent", a))}>{a}</Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => { const h = document.documentElement; h.dataset.density = h.dataset.density === "compact" ? "comfortable" : "compact"; }}>toggle compact</Button>
        </div>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button><Button variant="destructive">Destructive</Button><Button disabled>Disabled</Button>
          <Button onClick={() => toast.success("Saved")}>Toast</Button><Button variant="outline" onClick={() => setConfirm(true)}>Confirm dialog</Button>
        </div>
      </Block>

      <Block title="Form controls">
        <div className="grid max-w-md gap-3">
          <Input placeholder="Search tasks" />
          <label className="flex items-center gap-2 text-sm"><Checkbox /> Remember me</label>
          <label className="flex items-center gap-2 text-sm"><Switch /> Email digest</label>
          <Tabs defaultValue="all"><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="mine">Assigned to me</TabsTrigger><TabsTrigger value="over">Overdue</TabsTrigger></TabsList></Tabs>
        </div>
      </Block>

      <Block title="Badges and chips">
        <div className="flex flex-wrap items-center gap-4">
          {(["todo", "in_progress", "blocked", "done"] as const).map((s) => <StatusBadge key={s} status={s} />)}
          {(["low", "medium", "high", "urgent"] as const).map((p) => <PriorityBadge key={p} priority={p} />)}
          <LabelChip>Design</LabelChip><LabelChip tone="primary">Event</LabelChip><LabelChip tone="success">Shipped</LabelChip>
          <LabelChip tone="warning">Due soon</LabelChip><LabelChip tone="danger">Blocked</LabelChip><LabelChip tone="info">Idea</LabelChip>
        </div>
      </Block>

      <Block title="Progress">
        <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto_auto_auto]">
          <div className="space-y-3"><ProgressBar value={80} /><ProgressBar value={30} /><ProgressBar value={100} /></div>
          <ProgressRing value={72} size={96} /><ProgressRing value={18} size={96} /><ProgressRing value={100} size={96} />
        </div>
      </Block>

      <Block title="Stat cards">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Open tasks" value={24} delta={3} goodWhenUp={false} spark={[3, 5, 4, 8, 6, 9, 7]} />
          <StatCard label="Done this week" value={12} delta={4} spark={[1, 2, 2, 5, 3, 6, 8]} />
          <StatCard label="Overdue" value={2} delta={-1} goodWhenUp={false} />
          <StatCard label="Team progress" value={64} suffix="%" />
        </div>
      </Block>

      <Block title="People, time, inline edit, kbd">
        <div className="flex flex-wrap items-center gap-6">
          <AvatarStack people={people} max={4} />
          <RelativeTime iso="2026-12-20T09:30:00Z" />
          <InlineEdit value={title} onSave={setTitle} ariaLabel="Title" className="text-lg font-medium" />
          <span className="flex gap-1 text-sm text-muted-foreground">Press <Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
        </div>
      </Block>

      <Block title="Empty state and skeleton">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-card shadow-[var(--lift)]"><EmptyState title="No tasks yet" hint="Tasks you create or get assigned show up here." action={<Button size="sm"><Plus /> Create task</Button>} /></div>
          <div className="space-y-2 rounded-xl bg-card p-4 shadow-[var(--lift)]">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        </div>
      </Block>

      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Delete workspace?" description="This removes every task and page in it. This can't be undone." requireText="Home" onConfirm={() => { toast.success("Deleted (demo)"); }} />
    </div>
  );
}
