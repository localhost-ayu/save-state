import Image from "next/image";
import { STATUS_LABELS } from "@/features/library/constants";
import { cn } from "@/lib/cn";
import type { MatchCandidate, PreviewRow } from "../lib";

export type RowPick = { on: boolean; choice: string };

export function initialPicks(rows: PreviewRow[]) {
  return Object.fromEntries(
    rows.map((row) => [
      row.rowNumber,
      { on: !!row.row && !row.duplicate, choice: row.match.kind === "matched" ? String(row.match.game.igdbId) : "" },
    ]),
  ) as Record<number, RowPick>;
}

function describe(game: MatchCandidate) {
  return [game.title, game.releaseDate?.slice(0, 4), game.platforms.slice(0, 3).join(", ")].filter(Boolean).join(" · ");
}

function MatchInfo({
  row,
  pick,
  igdbAvailable,
  onChoose,
}: {
  row: PreviewRow;
  pick: RowPick;
  igdbAvailable: boolean;
  onChoose: (choice: string) => void;
}) {
  const title = row.row?.title ?? "";
  if (row.match.kind === "matched") {
    const game = row.match.game;
    return (
      <p className="flex min-w-0 items-center gap-2 text-xs text-muted">
        <span className="relative h-10 w-7 shrink-0 overflow-hidden rounded-[calc(var(--card-radius)*0.3)] bg-surface-raised">
          {game.coverUrl && <Image src={game.coverUrl} alt="" fill sizes="28px" className="object-cover" />}
        </span>
        <span className="truncate">IGDB: {describe(game)}</span>
      </p>
    );
  }
  if (row.match.kind === "none") {
    return (
      <p className="text-xs text-muted">
        {igdbAvailable ? "Não achamos no IGDB, entra como cadastro manual" : "Entra como cadastro manual"}
      </p>
    );
  }
  return (
    <select
      value={pick.choice}
      onChange={(event) => onChoose(event.target.value)}
      aria-label={`Jogo do IGDB para ${title}`}
      disabled={!pick.on}
      className={cn(
        "h-11 w-full min-w-0 rounded-control border bg-surface-solid px-2 text-sm text-text sm:max-w-80",
        pick.on && !pick.choice ? "border-accent" : "border-border-strong",
      )}
    >
      <option value="">Qual destes?</option>
      {row.match.candidates.map((game) => (
        <option key={game.igdbId} value={game.igdbId}>
          {describe(game)}
        </option>
      ))}
      <option value="manual">Nenhum, criar manual</option>
    </select>
  );
}

export function RowItem({
  row,
  pick,
  detail,
  igdbAvailable,
  onChange,
}: {
  row: PreviewRow;
  pick: RowPick;
  detail?: string;
  igdbAvailable: boolean;
  onChange: (next: Partial<RowPick>) => void;
}) {
  if (!row.row) {
    return (
      <li className="flex flex-col gap-1 rounded-control border border-border px-3 py-2 text-sm">
        <span className="font-label text-xs text-muted">Linha {row.rowNumber} · fica de fora</span>
        <span>{row.errors.join("; ")}</span>
      </li>
    );
  }
  const { title, platform, status } = row.row;
  const meta = [platform, STATUS_LABELS[status], detail].filter(Boolean).join(" · ");
  return (
    <li
      className={cn(
        "flex flex-col gap-2 rounded-control border border-border px-3 py-2 sm:flex-row sm:items-center sm:gap-4",
        !pick.on && "opacity-60",
      )}
    >
      {row.duplicate ? (
        <div className="flex min-h-11 flex-1 flex-col justify-center text-sm">
          <span className="font-medium">{title}</span>
          <span className="font-label text-xs text-muted">{meta} · já na biblioteca ou repetido</span>
        </div>
      ) : (
        <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={pick.on}
            onChange={(event) => onChange({ on: event.target.checked })}
            className="size-5 shrink-0 accent-[var(--accent)]"
          />
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{title}</span>
            <span className="font-label text-xs text-muted">{meta}</span>
            {row.errors.length > 0 && <span className="text-xs">Ignorado: {row.errors.join("; ")}</span>}
          </span>
        </label>
      )}
      {!row.duplicate && (
        <div className="min-w-0 sm:w-80 sm:shrink-0">
          <MatchInfo row={row} pick={pick} igdbAvailable={igdbAvailable} onChoose={(choice) => onChange({ choice })} />
        </div>
      )}
    </li>
  );
}
