import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading table">
      <Skeleton className="mb-6 h-9 w-56" />
      <Skeleton className="mb-3 h-8 w-72" />
      <Skeleton className="h-80 w-full" />
    </div>
  );
}
