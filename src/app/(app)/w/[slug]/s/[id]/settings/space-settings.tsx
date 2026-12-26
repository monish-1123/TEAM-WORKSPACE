"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ColorPicker } from "@/components/color-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { colorOf } from "@/lib/colors";
import type { Space } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { addSpaceMember, deleteSpace, removeSpaceMember, updateSpace } from "../../../spaces/actions";
import { SPACE_ACCESS } from "../../../spaces/new/new-space-form";

type Person = { id: string; full_name: string };
type Member = { userId: string; role: string; name: string };

export function SpaceSettings({ slug, space, members, people, isAdmin }: { slug: string; space: Space; members: Member[]; people: Person[]; isAdmin: boolean }) {
  const { state, pending, form } = useFormAction(updateSpace);
  const [color, setColor] = useState(colorOf(space.name, space.color));
  const [pick, setPick] = useState("");
  const [pickRole, setPickRole] = useState("editor");
  const [del, setDel] = useState(false);
  const available = people.filter((p) => !members.some((m) => m.userId === p.id));
  const sel = "h-8 rounded-md border border-input bg-transparent px-2 text-sm";
  return (
    <div className="space-y-10">
      <form {...form} className="space-y-5">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="id" value={space.id} />
        <input type="hidden" name="icon" value={space.icon} />
        <input type="hidden" name="color" value={color} />
        <div className="space-y-1.5"><Label htmlFor="s-name">Name</Label><Input id="s-name" name="name" defaultValue={space.name} required maxLength={80} /></div>
        <div className="space-y-1.5"><Label htmlFor="s-desc">Description</Label><Textarea id="s-desc" name="description" defaultValue={space.description} rows={2} maxLength={500} /></div>
        <div className="space-y-2"><Label>Colour</Label><ColorPicker value={color} onChange={setColor} /></div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Who can see it</legend>
          {SPACE_ACCESS.filter(([k]) => k !== "admins" || isAdmin || space.access === "admins").map(([k, label, hint]) => (
            <label key={k} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-accent has-checked:border-primary has-checked:bg-primary-soft">
              <input type="radio" name="access" value={k} defaultChecked={space.access === k} className="mt-1 accent-[var(--primary)]" />
              <span><span className="block text-sm font-medium">{label}</span><span className="block text-[13px] text-muted-foreground">{hint}</span></span>
            </label>
          ))}
        </fieldset>
        <div className="flex items-center gap-3"><Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button><FormMessage state={state} /></div>
      </form>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Members</h2>
        <p className="text-[13px] text-muted-foreground">Add people to give them edit access in a Closed space, or to let them in at all in a Private one.</p>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {members.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Nobody added yet.</li>}
          {members.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-4 py-2 text-sm">
              <span className="flex-1 truncate">{m.name}</span>
              <span className="text-xs capitalize text-muted-foreground">{m.role}</span>
              <Button variant="ghost" size="sm" onClick={async () => { const r = await removeSpaceMember(slug, space.id, m.userId); if (!r.ok) toast.error(r.error); }}>Remove</Button>
            </li>
          ))}
        </ul>
        {available.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <select aria-label="Person" value={pick} onChange={(e) => setPick(e.target.value)} className={sel}><option value="">Add a person…</option>{available.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
            <select aria-label="Role" value={pickRole} onChange={(e) => setPickRole(e.target.value)} className={sel}><option value="owner">Owner</option><option value="editor">Editor</option><option value="commenter">Commenter</option><option value="viewer">Viewer</option></select>
            <Button variant="outline" disabled={!pick} onClick={async () => { const r = await addSpaceMember(slug, space.id, pick, pickRole); if (!r.ok) toast.error(r.error); else setPick(""); }}>Add</Button>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-lg border border-danger/40 p-4">
        <h2 className="text-sm font-medium text-danger">Delete space</h2>
        <p className="text-[13px] text-muted-foreground">Sub-spaces go with it. Pages inside stay in the workspace.</p>
        <Button variant="destructive" onClick={() => setDel(true)}>Delete space</Button>
        <ConfirmDialog open={del} onOpenChange={setDel} title={`Delete ${space.name}?`} description="This hides the space and its sub-spaces for everyone." confirmLabel="Delete space" onConfirm={async () => { const r = await deleteSpace(slug, space.id); if (r && !r.ok) toast.error(r.error); }} />
      </section>
    </div>
  );
}
