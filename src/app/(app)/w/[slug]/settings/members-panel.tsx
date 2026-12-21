"use client";

import { useState, useTransition } from "react";
import { Copy, Link2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { createInvite, removeMember, revokeInvite, setMemberRole } from "../../../workspaces/actions";

export type MemberRow = { userId: string; name: string; email: string | null; avatar: string | null; role: string };
export type InviteRow = { id: string; code: string; role: string; expiresAt: string | null; uses: number };

const select = "h-8 rounded-md border border-input bg-transparent px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

export function MembersPanel({ slug, me, members, invites, canManage }: { slug: string; me: string; members: MemberRow[]; invites: InviteRow[]; canManage: boolean }) {
  const [role, setRole] = useState("member");
  const [link, setLink] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MemberRow | null>(null);
  const [pending, start] = useTransition();
  const url = (code: string) => `${location.origin}/join/${code}`;
  const copy = async (u: string) => { await navigator.clipboard.writeText(u); toast.success("Link copied"); };

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-sm font-medium">Invite people</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Anyone with the link can join for 7 days, with the role you pick.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select aria-label="Role for invited people" value={role} onChange={(e) => setRole(e.target.value)} className={select}>
            <option value="member">Member</option><option value="viewer">Viewer</option>{canManage && <option value="admin">Admin</option>}
          </select>
          <Button disabled={pending} onClick={() => start(async () => {
            const r = await createInvite(slug, role);
            if (!r.ok || !r.code) { toast.error(r.ok ? "Could not create the link" : r.error); return; }
            setLink(url(r.code)); await copy(url(r.code));
          })}><Link2 className="size-4" aria-hidden />Create invite link</Button>
        </div>
        {link && <p className="mt-2 break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">{link}</p>}
        {invites.length > 0 && (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border text-sm">
            {invites.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-3 py-2">
                <span className="flex-1 truncate font-mono text-xs text-muted-foreground">…{i.code.slice(-8)}</span>
                <span className="capitalize">{i.role}</span>
                <span className="text-xs text-muted-foreground">{i.uses} joined</span>
                <button aria-label="Copy link" onClick={() => copy(url(i.code))} className="rounded p-1 text-muted-foreground hover:bg-accent"><Copy className="size-4" /></button>
                <button onClick={() => start(async () => { const r = await revokeInvite(slug, i.id); if (!r.ok) toast.error(r.error); else toast.success("Link revoked"); })} className="text-xs text-muted-foreground hover:text-danger">Revoke</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="text-sm font-medium">Members <span className="font-mono text-subtle-foreground">{members.length}</span></h2>
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {members.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-3 py-2.5">
              <Avatar name={m.name} url={m.avatar} size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.name}{m.userId === me && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
              </div>
              {m.role === "owner" || !canManage ? (
                <span className="text-sm capitalize text-muted-foreground">{m.role}</span>
              ) : (
                <select aria-label={`Role of ${m.name}`} defaultValue={m.role} className={select}
                  onChange={(e) => start(async () => { const r = await setMemberRole(slug, m.userId, e.target.value); if (!r.ok) toast.error(r.error); else toast.success("Role updated"); })}>
                  <option value="admin">Admin</option><option value="member">Member</option><option value="viewer">Viewer</option>
                </select>
              )}
              {canManage && m.role !== "owner" && (
                <button aria-label={`Remove ${m.name}`} onClick={() => setRemoving(m)} className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-danger"><Trash2 className="size-4" /></button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <ConfirmDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={`Remove ${removing?.name ?? ""}?`}
        description="They lose access to this workspace. Their tasks and pages stay." confirmLabel="Remove"
        onConfirm={async () => { if (!removing) return; const r = await removeMember(slug, removing.userId); if (!r.ok) toast.error(r.error); else toast.success("Removed"); }} />
    </section>
  );
}
