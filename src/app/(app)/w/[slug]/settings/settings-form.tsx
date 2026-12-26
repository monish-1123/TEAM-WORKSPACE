"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FormMessage } from "@/components/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFormAction } from "@/lib/use-form-action";
import { saveWorkspaceGeneral, setWorkspaceFlag } from "../../../workspaces/actions";

type Key = "members_can_create_tasks" | "viewers_can_comment" | "members_can_create_spaces";

function Perm({ slug, flag, initial, title, hint, locked, lockedNote }: {
  slug: string; flag: Key; initial: boolean; title: string; hint: string; locked?: boolean; lockedNote?: string;
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const change = (v: boolean) => {
    setOn(v);
    start(async () => {
      const r = await setWorkspaceFlag({ slug, key: flag, value: v });
      if (!r.ok) { setOn(!v); toast.error(r.error); } else toast.success("Saved");
    });
  };
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{hint}</p>
        {locked && lockedNote && <p className="mt-1 text-xs text-subtle-foreground">{lockedNote}</p>}
      </div>
      <Switch checked={on} onCheckedChange={change} disabled={locked || pending} aria-label={title} className="mt-1" />
    </div>
  );
}

export function SettingsForm(p: { slug: string; name: string; description: string; isOwner: boolean; membersCanCreateTasks: boolean; viewersCanComment: boolean; membersCanCreateSpaces: boolean }) {
  const { state, pending, form } = useFormAction(saveWorkspaceGeneral);
  return (
    <div className="space-y-10">
      <form {...form} className="space-y-4">
        <h2 className="text-sm font-medium">General</h2>
        <input type="hidden" name="slug" value={p.slug} />
        <div className="space-y-1.5">
          <Label htmlFor="s-name">Name</Label>
          <Input id="s-name" name="name" defaultValue={p.name} required minLength={2} maxLength={50} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-desc">Description</Label>
          <Textarea id="s-desc" name="description" defaultValue={p.description} maxLength={160} rows={2} />
        </div>
        <FormMessage state={state} />
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </form>

      <section>
        <h2 className="text-sm font-medium">Permissions</h2>
        <div className="mt-2 divide-y divide-border rounded-lg border border-border px-4">
          <Perm slug={p.slug} flag="members_can_create_tasks" initial={p.membersCanCreateTasks} title="Members can create tasks"
            hint="Off: only the owner and admins create tasks. On: every member can add tasks too."
            locked={!p.isOwner} lockedNote="Only the workspace owner can change this." />
          <Perm slug={p.slug} flag="members_can_create_spaces" initial={p.membersCanCreateSpaces} title="Members can create spaces"
            hint="Spaces are the sections of the workspace, like channels." />
          <Perm slug={p.slug} flag="viewers_can_comment" initial={p.viewersCanComment} title="Viewers can comment"
            hint="Viewers are read-only by default." />
        </div>
      </section>
    </div>
  );
}
