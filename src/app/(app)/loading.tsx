import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion className="flex flex-col gap-6">
      <Skeleton className="h-9 w-48" />
      <div className="flex flex-col gap-3 rounded-card surface p-5">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-3/4" />
      </div>
      <div className="h-48 rounded-card surface" aria-hidden="true" />
    </LoadingRegion>
  );
}
