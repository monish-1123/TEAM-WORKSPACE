import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading tasks">
      <div className="flex items-center justify-between pb-6"><Skeleton className="h-9 w-40" /><Skeleton className="h-8 w-28" /></div>
      <div className="mb-4 flex gap-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-8 w-24" /><Skeleton className="h-8 w-24" /></div>
      <div className="space-y-2">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
    </div>
  );
}
