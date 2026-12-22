"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { acceptInvite } from "../../(app)/workspaces/actions";

export function JoinButton({ code }: { code: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6 space-y-3">
      <Button className="w-full" disabled={pending} onClick={() => start(async () => { const r = await acceptInvite(code); if (r && !r.ok) setError(r.error); })}>
        {pending ? "Joining…" : "Join workspace"}
      </Button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Link href="/dashboard" className="block text-xs text-muted-foreground hover:text-foreground">Not now</Link>
    </div>
  );
}
