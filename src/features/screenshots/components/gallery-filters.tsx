import type { Route } from "next";
import Form from "next/form";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import type { GalleryFacets } from "../queries";
import type { GalleryFilters as Filters } from "../schemas";

const SELECT = "h-11 min-w-0 rounded-control border border-border-strong bg-surface-solid px-2 text-sm text-text";

export function GalleryFilters({
  action,
  facets,
  filters,
}: {
  action: Route;
  facets: GalleryFacets;
  filters: Filters;
}) {
  return (
    <Form
      key={`${filters.entryId}-${filters.year}`}
      action={action}
      className="flex flex-wrap items-center gap-2 rounded-card scrim p-3.5"
    >
      <label className="sr-only" htmlFor="gallery-game">
        Jogo
      </label>
      <select
        id="gallery-game"
        name="game"
        defaultValue={filters.entryId ?? ""}
        className={`${SELECT} w-full sm:w-auto sm:max-w-80 sm:flex-1`}
      >
        <option value="">Todos os jogos ({facets.total})</option>
        {facets.games.map((game) => (
          <option key={game.id} value={game.id}>
            {game.title} ({game.count})
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="gallery-year">
        Ano
      </label>
      <select id="gallery-year" name="year" defaultValue={filters.year ?? ""} className={SELECT}>
        <option value="">Todos os anos</option>
        {facets.years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
      <button type="submit" className={buttonClass("secondary")}>
        Filtrar
      </button>
      {(filters.entryId || filters.year) && (
        <Link
          href={action}
          className="inline-flex min-h-11 items-center px-3 text-sm text-page-muted underline-offset-4 hover:text-page hover:underline"
        >
          Limpar
        </Link>
      )}
    </Form>
  );
}
