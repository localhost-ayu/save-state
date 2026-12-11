import type { Route } from "next";
import Link from "next/link";

type Props = { year: number; message: string; href: Route; cta: string };

export function WrappedEmpty({ year, message, href, cta }: Props) {
  return (
    <section className="wrapped-in mx-auto flex w-full max-w-md flex-col items-center gap-5 rounded-card surface px-6 py-10 text-center text-text">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-35">
        <path
          d="M12 4h66l14 14v70a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
          className="fill-none stroke-muted"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        <rect x="28" y="4" width="40" height="24" rx="2" className="fill-none stroke-muted" strokeWidth="2.5" />
        <rect x="20" y="48" width="60" height="38" rx="3" className="fill-surface-raised" />
      </svg>
      <h1 className="font-display text-[1.875rem] leading-[1.1] font-bold">Nenhum save em {year} (ainda)</h1>
      <p className="max-w-[18.75rem] leading-normal text-muted">{message}</p>
      <Link
        href={href}
        className="wrapped-press inline-flex min-h-12 items-center rounded-card bg-accent-fill px-6 font-semibold text-accent-fill-contrast"
      >
        {cta}
      </Link>
    </section>
  );
}
