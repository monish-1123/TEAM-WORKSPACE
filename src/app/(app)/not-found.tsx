import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      hint="It doesn't exist, or you don't have access to it."
      action={<Button render={<Link href="/dashboard" />}>Go home</Button>}
    />
  );
}
