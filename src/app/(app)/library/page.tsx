import type { Metadata } from "next";
import Link from "next/link";
import { type CSSProperties, Suspense } from "react";
import { AddGame } from "@/features/library/components/add-game";
import { LibraryFilters } from "@/features/library/components/library-filters";
import { LibraryGrid } from "@/features/library/components/library-grid";
import { LibrarySkeleton } from "@/features/library/components/skeletons";
import { GAME_STATUSES } from "@/features/library/constants";
import type { LibraryFilter } from "@/features/library/pagination";
import { getLibraryCounts, getLibraryPage } from "@/features/library/queries";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Biblioteca" };

function parseFilter(value: unknown): LibraryFilter | undefined {
  if (value === "platinum") return "platinum";
  return GAME_STATUSES.find((status) => status === value);
}

async function Library({ searchParams }: PageProps<"/library">) {
  const params = await searchParams;
  const filter = parseFilter(params.status);
  const search = typeof params.q === "string" && params.q.trim() ? params.q.trim() : undefined;
  const [page, counts, totals] = await Promise.all([
    getLibraryPage({ status: filter, search }),
    getLibraryCounts(search),
    search ? getLibraryCounts() : undefined,
  ]);
  const total = (totals ?? counts).all;

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="font-display text-3xl font-bold">Biblioteca</h1>
        <span className="rounded-[6px] scrim px-2 py-0.5 font-label text-xs text-page-muted">
          <span aria-hidden="true" className="roll" style={{ "--num": total } as CSSProperties} />
          <span className="sr-only">{total}</span> {total === 1 ? "JOGO" : "JOGOS"}
        </span>
        <Link
          href="/library/finished"
          transitionTypes={["nav-forward"]}
          className="ml-auto inline-flex min-h-11 press items-center rounded-control scrim px-3 text-sm text-page-muted transition hover:text-page"
        >
          Galeria de finalizados →
        </Link>
      </div>
      <div className="flex flex-col gap-3.5 rounded-card scrim p-3.5">
        <AddGame />
        <LibraryFilters filter={filter} search={search} counts={counts} />
      </div>
      {page.entries.length === 0 ? (
        <div className="rounded-card scrim px-4 py-10 text-center text-page">
          {total === 0
            ? "Sua biblioteca está vazia. Busque um jogo na IGDB ou cadastre manualmente."
            : "Nenhum jogo com esses filtros."}
        </div>
      ) : (
        <LibraryGrid key={`${filter ?? "all"}:${search ?? ""}`} page={page} status={filter} search={search} />
      )}
    </>
  );
}

export default function LibraryPage(props: PageProps<"/library">) {
  return (
    <Page>
      <div className="flex flex-col gap-5">
        <Suspense fallback={<LibrarySkeleton />}>
          <Library {...props} />
        </Suspense>
      </div>
    </Page>
  );
}
