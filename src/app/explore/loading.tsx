import { Skeleton } from "@/components/ui/skeleton";

export default function ExploreLoading() {
  return (
    <div className="container-page space-y-6 py-16" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading portfolios…</span>
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-12 w-3/4 max-w-2xl" />
      <Skeleton className="h-10 w-full max-w-3xl" />
      <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
    </div>
  );
}
