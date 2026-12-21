"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { leaveWorkspace } from "../../workspaces/actions";

export function LeaveButton({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-danger">Leave</button>
      <ConfirmDialog open={open} onOpenChange={setOpen} title={`Leave ${name}?`} description="You lose access until someone invites you again." confirmLabel="Leave"
        onConfirm={async () => { const r = await leaveWorkspace(slug); if (r && !r.ok) toast.error(r.error); }} />
    </>
  );
}
