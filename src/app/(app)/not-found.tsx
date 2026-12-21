import Link from "next/link";
import { btnQuiet, card } from "@/components/ui";

export default function NotFound() {
  return (
    <div className={`${card} p-8 text-center`}>
      <h1 className="text-base font-medium">Not found</h1>
      <p className="mt-1 text-sm text-ink-2">That page doesn&apos;t exist, or you can&apos;t see it.</p>
      <Link href="/dashboard" className={`${btnQuiet} mt-4`}>Back to dashboard</Link>
    </div>
  );
}
