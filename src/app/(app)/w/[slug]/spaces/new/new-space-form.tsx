"use client";

import { useState } from "react";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/lib/use-form-action";
import { createSpace } from "../actions";

// from the most open to the strictest
export const SPACE_ACCESS = [
  ["open", "Open", "Everyone in the workspace can see and edit."],
  ["closed", "Closed", "Everyone can see it. Only space members can edit."],
  ["private", "Private", "Only people you add can see that it exists."],
  ["admins", "Admins only", "Only the owner and admins can see it. Nobody else, anywhere."],
] as const;
const EMOJI = ["📁", "📅", "👥", "🚀", "💰", "📣", "🧪", "🎨", "📚", "🛠️", "🏆", "🌍"];
const COLORS = ["#0f766e", "#4f46e5", "#2563eb", "#7c3aed", "#be123c", "#c2410c", "#475569", "#15803d"];

export function NewSpaceForm({ slug, parent, parentAccess, isAdmin }: { slug: string; parent: string; parentAccess: string; isAdmin: boolean }) {
  const { state, pending, form } = useFormAction(createSpace, true);
  const [icon, setIcon] = useState("📁");
  const [color, setColor] = useState(COLORS[0]);
  return (
    <form {...form} className="space-y-6">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="parent" value={parent} />
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={color} />
      <div className="space-y-1.5">
        <Label htmlFor="sp-name">Name</Label>
        <Input id="sp-name" name="name" required maxLength={80} autoFocus placeholder="Events" />
      </div>
      <div className="space-y-2">
        <Label>Icon and colour</Label>
        <div className="flex flex-wrap gap-1.5">
          {EMOJI.map((e) => <button key={e} type="button" aria-pressed={icon === e} aria-label={`Icon ${e}`} onClick={() => setIcon(e)} className={`grid size-9 place-items-center rounded-md border text-lg ${icon === e ? "border-primary bg-primary-soft" : "border-border hover:bg-accent"}`}>{e}</button>)}
        </div>
        <div className="flex gap-2">
          {COLORS.map((c) => <button key={c} type="button" aria-pressed={color === c} aria-label={`Colour ${c}`} onClick={() => setColor(c)} style={{ background: c }} className={`size-6 rounded-full ring-offset-2 ring-offset-card ${color === c ? "ring-2 ring-foreground" : ""}`} />)}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sp-desc">Description <span className="text-muted-foreground">(optional)</span></Label>
        <Textarea id="sp-desc" name="description" rows={2} maxLength={500} />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Who can see it</legend>
        {SPACE_ACCESS.slice(SPACE_ACCESS.findIndex(([k]) => k === parentAccess)).filter(([k]) => k !== "admins" || isAdmin).map(([k, label, hint]) => (
          <label key={k} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-accent has-checked:border-primary has-checked:bg-primary-soft">
            <input type="radio" name="access" value={k} defaultChecked={k === parentAccess} className="mt-1 accent-[var(--primary)]" />
            <span><span className="block text-sm font-medium">{label}</span><span className="block text-[13px] text-muted-foreground">{hint}</span></span>
          </label>
        ))}
        {parentAccess !== "open" && <p className="text-[13px] text-muted-foreground">A sub-space cannot be more open than the space it is in.</p>}
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="sp-several">Create sub-spaces too <span className="text-muted-foreground">(optional, one name per line)</span></Label>
        <Textarea id="sp-several" name="several" rows={3} maxLength={2000} placeholder={"Maths\nPhysics\nChemistry"} />
      </div>
      <FormMessage state={state} />
      <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create space"}</Button></div>
    </form>
  );
}
