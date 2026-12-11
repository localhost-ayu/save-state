import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-control bg-surface-raised motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

export function LoadingRegion({ className, children }: ComponentProps<"div">) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Carregando…</span>
      {children}
    </div>
  );
}
