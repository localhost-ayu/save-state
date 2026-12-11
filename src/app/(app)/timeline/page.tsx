import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PlatinumTrophy } from "@/features/library/components/platinum-trophy";
import { daysInYear, formatPartialDate } from "@/features/timeline/lib";
import { getTimeline } from "@/features/timeline/queries";
import { cn } from "@/lib/cn";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Linha do tempo" };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function MonthGrid() {
  return (
    <div className="pointer-events-none absolute inset-0 grid grid-cols-12" aria-hidden="true">
      {MONTHS.map((month) => (
        <span key={month} className="border-l border-border first:border-l-0" />
      ))}
    </div>
  );
}

async function Timeline({ searchParams }: PageProps<"/timeline">) {
  const { year: yearParam } = await searchParams;
  await connection();
  const currentYear = new Date().getFullYear();
  const parsed = Number(yearParam);
  const year = Number.isInteger(parsed) && parsed > 1970 && parsed <= currentYear ? parsed : currentYear;
  const items = await getTimeline(year);
  const total = daysInYear(year);

  return (
    <div className="flex flex-col gap-4 rounded-card surface p-5 text-text">
      <div className="-ml-2 flex items-center gap-1">
        <Link
          href={`/timeline?year=${year - 1}`}
          transitionTypes={["nav-back"]}
          className="flex size-11 press items-center justify-center rounded-control text-lg text-muted transition hover:bg-surface-raised hover:text-text"
          aria-label="Ano anterior"
        >
          ←
        </Link>
        <h2 className="font-display text-xl font-semibold">{year}</h2>
        {year < currentYear && (
          <Link
            href={`/timeline?year=${year + 1}`}
            transitionTypes={["nav-forward"]}
            className="flex size-11 press items-center justify-center rounded-control text-lg text-muted transition hover:bg-surface-raised hover:text-text"
            aria-label="Próximo ano"
          >
            →
          </Link>
        )}
      </div>

      <Page id={year}>
        {items.length === 0 ? (
          <p className="py-12 text-center text-muted">Nenhum jogo com datas registradas em {year}.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            <li className="grid grid-cols-[minmax(0,10rem)_1fr] gap-3" aria-hidden="true">
              <span />
              <div className="grid grid-cols-12 font-label text-[10px] tracking-[0.08em] text-muted uppercase">
                {MONTHS.map((month) => (
                  <span key={month} className="truncate pl-1">
                    {month}
                  </span>
                ))}
              </div>
            </li>
            {items.map((item, index) => (
              <li key={item.id} className="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3">
                <Link
                  href={`/games/${item.entry.id}`}
                  transitionTypes={["nav-forward"]}
                  className="flex min-w-0 items-center gap-1 text-sm hover:underline"
                >
                  <span className="truncate">{item.entry.game.title}</span>
                  {item.entry.is_platinum && <PlatinumTrophy className="size-3.5 shrink-0 text-platinum" />}
                </Link>
                <div className="relative h-6 overflow-hidden rounded bg-surface-raised">
                  <MonthGrid />
                  <div
                    title={`${formatPartialDate({ date: item.started_on, precision: item.started_precision })} – ${formatPartialDate({ date: item.finished_on, precision: item.finished_precision })}`}
                    className={cn(
                      "absolute inset-y-0 grow-x rounded bg-accent",
                      item.segment.ongoing && "opacity-70",
                      (item.segment.fuzzyStart || item.segment.fuzzyEnd) && "opacity-50",
                    )}
                    style={{
                      left: `${(item.segment.startDay / total) * 100}%`,
                      width: `${Math.max(((item.segment.endDay - item.segment.startDay + 1) / total) * 100, 0.8)}%`,
                      animationDelay: `${Math.min(index, 12) * 45}ms`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Page>
    </div>
  );
}

export default function TimelinePage(props: PageProps<"/timeline">) {
  return (
    <Page>
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-2xl font-semibold">Linha do tempo</h1>
        <Suspense fallback={<p className="text-muted">Carregando…</p>}>
          <Timeline {...props} />
        </Suspense>
      </div>
    </Page>
  );
}
