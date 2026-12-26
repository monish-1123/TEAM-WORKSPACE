import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-8">
      <Skeleton className="h-9 w-56" />
      <div className="max-w-(--doc-width) space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}</div>
    </div>
  );
}
