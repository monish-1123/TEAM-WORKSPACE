import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the page header + a list so nothing jumps when the real page arrives.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="space-y-2 pb-6">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    </div>
  );
}
