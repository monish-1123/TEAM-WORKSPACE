"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { FormMessage } from "@/components/form-message";
import { WorkspaceIcon } from "@/components/workspace-icon";
import { TEMPLATES } from "@/lib/templates";
import { Button } from "@/components/ui/button";
import { FieldTick } from "@/components/field-tick";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/lib/use-form-action";
import { checkSlug, createWorkspace } from "../actions";

const EMOJI = ["🎓", "💻", "🚀", "🎨", "🎵", "📚", "🧪", "🏆", "🎮", "🌱", "⚡", "🔧", "📣", "🎯", "🧠", "🛠️", "🌍", "🎉", "📷", "☕", "🏀", "🤖", "📈", "🧩"];
const COLORS = ["#0f766e", "#4f46e5", "#2563eb", "#7c3aed", "#be123c", "#c2410c", "#475569", "#15803d"];
const CATEGORIES = [
  ["society", "Club or society"], ["engineering", "Engineering team"], ["startup", "Startup"],
  ["class", "Class or study group"], ["event", "Event"], ["personal", "Personal"], ["other", "Other"],
] as const;

// while typing, a dash at the end is allowed: the next letter comes after it
const typing = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").slice(0, 40);
const slugify = (s: string) => typing(s).replace(/-$/, "");

function Perm({ title, hint, on, onChange }: { title: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={on} onCheckedChange={onChange} aria-label={title} className="mt-1" />
    </div>
  );
}

export function NewWorkspaceForm() {
  const { state, pending, form } = useFormAction(createWorkspace);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [icon, setIcon] = useState("🎓");
  const [color, setColor] = useState(COLORS[0]);
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("society");
  const [template, setTemplate] = useState("blank");
  const [tasksOn, setTasksOn] = useState(false);
  const [commentOn, setCommentOn] = useState(false);
  const [avail, setAvail] = useState<"idle" | "checking" | "yes" | "no">("idle");

  useEffect(() => {
    if (slug.length < 3 || slug.endsWith("-")) return;
    const t = setTimeout(() => {
      setAvail("checking");
      checkSlug(slug).then((ok) => setAvail(ok ? "yes" : "no"), () => setAvail("idle"));
    }, 400);
    return () => clearTimeout(t);
  }, [slug]);

  const shownAvail = slug.length < 3 || slug.endsWith("-") ? "idle" : avail;

  return (
    <form {...form} className="space-y-8">
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="template" value={template} />
      <input type="hidden" name="slug" value={slugify(slug)} />
      <input type="hidden" name="membersCanCreateTasks" value={tasksOn ? "1" : "0"} />
      <input type="hidden" name="viewersCanComment" value={commentOn ? "1" : "0"} />

      <section className="flex items-center gap-4">
        <WorkspaceIcon name={name || "Workspace"} icon={icon} color={color} size={64} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="ws-name">Workspace name</Label>
          <div className="relative">
            <Input id="ws-name" name="name" required minLength={2} maxLength={50} autoFocus placeholder="CS Society" value={name} className="pr-9"
              onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
            <FieldTick />
          </div>
        </div>
      </section>

      <section className="space-y-1.5">
        <Label htmlFor="ws-slug">Web address</Label>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">/w/</span>
          <Input id="ws-slug" required minLength={3} maxLength={40} value={slug} className="font-mono"
            onChange={(e) => { setSlugTouched(true); setSlug(typing(e.target.value)); }} onBlur={() => setSlug(slugify(slug))} />
          <span className="w-24 text-xs" aria-live="polite">
            {shownAvail === "checking" && <span className="inline-flex items-center gap-1 text-muted-foreground"><Loader2 className="size-3 animate-spin" />Checking</span>}
            {shownAvail === "yes" && <span className="inline-flex items-center gap-1 text-success"><Check className="size-3" />Available</span>}
            {shownAvail === "no" && <span className="inline-flex items-center gap-1 text-danger"><X className="size-3" />Taken</span>}
          </span>
        </div>
      </section>

      <section className="space-y-3">
        <Label>Icon</Label>
        <div className="flex flex-wrap gap-1.5">
          {EMOJI.map((e) => (
            <button key={e} type="button" onClick={() => setIcon(e)} aria-label={`Icon ${e}`} aria-pressed={icon === e}
              className={`grid size-9 place-items-center rounded-md border text-lg transition-colors ${icon === e ? "border-primary bg-primary-soft" : "border-border hover:bg-accent"}`}>{e}</button>
          ))}
        </div>
        <Label>Colour</Label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Colour ${c}`} aria-pressed={color === c}
              style={{ background: c }} className={`size-7 rounded-full ring-offset-2 ring-offset-card transition ${color === c ? "ring-2 ring-foreground" : ""}`} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="ws-desc">Description <span className="text-muted-foreground">(optional)</span></Label>
          <Textarea id="ws-desc" name="description" maxLength={160} rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What is this workspace for?" />
          <p className="text-right text-xs text-muted-foreground">{desc.length}/160</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ws-cat">Category</Label>
          <select id="ws-cat" value={category} onChange={(e) => setCategory(e.target.value)}
            className="h-8 w-full rounded-md border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium">Start from a template</h2>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" aria-pressed={template === t.id} onClick={() => setTemplate(t.id)}
              className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${template === t.id ? "border-primary bg-primary-soft" : "border-border hover:bg-accent"}`}>
              <span aria-hidden className="text-xl">{t.icon}</span>
              <span><span className="block text-sm font-medium">{t.name}</span><span className="block text-[13px] text-muted-foreground">{t.blurb}</span></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium">Permissions</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">You and your admins can always do these. You can change them later in workspace settings.</p>
        <div className="mt-2 divide-y divide-border rounded-lg border border-border px-4">
          <Perm title="Members can create tasks" hint="Off: only you and admins create tasks. On: every member can add tasks too." on={tasksOn} onChange={setTasksOn} />
          <Perm title="Viewers can comment" hint="Viewers are read-only by default. Turn this on to let them comment." on={commentOn} onChange={setCommentOn} />
        </div>
      </section>

      <FormMessage state={state} />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || name.trim().length < 2 || slug.length < 3 || shownAvail === "no"}>
          {pending ? "Creating…" : "Create workspace"}
        </Button>
      </div>
    </form>
  );
}
