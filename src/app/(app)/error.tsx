"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      title="Something went wrong"
      hint="It's on our side. Try again, or head back home."
      action={<div className="flex gap-2"><Button onClick={reset}>Try again</Button><Button variant="outline" render={<Link href="/dashboard" />}>Go home</Button></div>}
    />
  );
}
