import type { Route } from "next";
import Link from "next/link";

type Props = { year: number; message: string; href: Route; cta: string };

export function WrappedEmpty({ year, message, href, cta }: Props) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-card surface p-8 text-center text-text">
      <p className="font-label text-xs font-bold tracking-[0.12em] text-muted uppercase">Retrospectiva {year}</p>
      <h1 className="font-display text-2xl font-bold">Memory card vazio</h1>
      <p className="text-[15px] text-muted">{message}</p>
      <Link
        href={href}
        className="inline-flex min-h-11 items-center rounded-control bg-accent-fill px-4 text-sm font-medium text-accent-fill-contrast hover:opacity-90"
      >
        {cta}
      </Link>
    </section>
  );
}
