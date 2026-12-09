import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export function LibrarySkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline gap-3">
        <h1 className="font-display text-3xl font-bold">Biblioteca</h1>
        <span aria-hidden="true" className="h-5 w-16 rounded-[6px] scrim" />
      </div>
      <LoadingRegion className="flex flex-col gap-5">
        <div className="flex flex-col gap-3.5 rounded-card scrim p-3.5">
          <Skeleton className="h-11 w-full" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-9 w-24 shrink-0" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-card surface p-2">
              <Skeleton className="aspect-[3/4] w-full" />
              <div className="flex flex-col gap-1.5 px-1 pb-1">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </LoadingRegion>
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5 rounded-card scrim p-2.5">
        <Skeleton className="h-11 min-w-48 flex-1" />
        <Skeleton className="h-11 w-44" />
      </div>
      <div aria-hidden="true" className="h-12 rounded-card scrim sm:hidden" />
      <div className="flex items-start gap-3">
        {Array.from({ length: 4 }, (_, column) => (
          <div
            key={column}
            className={cn(
              "w-full flex-col gap-2 rounded-card surface p-2.5 sm:flex sm:min-w-60 sm:flex-1 sm:basis-0",
              column === 0 ? "flex" : "hidden",
            )}
          >
            <Skeleton className="h-9 w-32" />
            {Array.from({ length: 3 - (column % 2) }, (_, card) => (
              <div
                key={card}
                className="flex gap-3 rounded-[calc(var(--card-radius)*0.7)] border border-border bg-surface-solid p-2.5"
              >
                <Skeleton className="aspect-[3/4] w-[60px] shrink-0" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function GameDetailSkeleton() {
  return (
    <LoadingRegion className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <Skeleton className="aspect-[3/4] w-full max-w-64 justify-self-center rounded-card lg:justify-self-auto" />
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-2 rounded-card surface p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-2 h-16 w-full max-w-prose" />
        </div>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex flex-col gap-3 rounded-card surface p-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-3/4" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
