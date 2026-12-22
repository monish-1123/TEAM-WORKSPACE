"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteWorkspace, transferOwnership } from "../../../workspaces/actions";

export function DangerPanel({ slug, name, others, canDelete }: { slug: string; name: string; others: { id: string; name: string }[]; canDelete: boolean }) {
  const [target, setTarget] = useState("");
  const [open, setOpen] = useState(false);
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  return (
    <section className="space-y-4 rounded-lg border border-danger/40 p-4">
      <h2 className="text-sm font-medium text-danger">Danger zone</h2>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="New owner" value={target} onChange={(e) => setTarget(e.target.value)} className="h-8 rounded-md border border-input bg-transparent px-2 text-sm">
          <option value="">Transfer ownership to…</option>
          {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <Button variant="outline" disabled={!target} onClick={() => setConfirmTransfer(true)}>Transfer</Button>
      </div>
      {canDelete && <Button variant="destructive" onClick={() => setOpen(true)}>Delete workspace</Button>}
      <ConfirmDialog open={confirmTransfer} onOpenChange={setConfirmTransfer} title="Transfer ownership?" description="You become an admin. Only the new owner can change who may create tasks, transfer or delete the workspace." confirmLabel="Transfer"
        onConfirm={async () => { const r = await transferOwnership(slug, target); if (!r.ok) toast.error(r.error); else { toast.success("Ownership transferred"); setTarget(""); } }} />
      <ConfirmDialog open={open} onOpenChange={setOpen} title={`Delete ${name}?`} description="All tasks, pages and spaces in this workspace are deleted for good." confirmLabel="Delete workspace" requireText={name}
        onConfirm={async () => { const r = await deleteWorkspace(slug, name); if (r && !r.ok) toast.error(r.error); }} />
    </section>
  );
}
