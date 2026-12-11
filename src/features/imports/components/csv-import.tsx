"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { STATUS_LABELS } from "@/features/library/constants";
import { cn } from "@/lib/cn";
import { confirmCsvImport, previewCsvImport, type CsvPreview } from "../actions";
import type { MatchCandidate, PreviewRow } from "../lib";

const TEMPLATE = `title,platform,status,rating,platinum,ownership,started_on,finished_on,hours,review
Hollow Knight,Switch,completed,9.5,yes,digital,2024-02-01,2024-03,42,"Hard, but fair."
Hades,PC,playing,,,digital|subscription,10/05/2025,,12.5,
Pokémon Red,Game Boy,backlog,,,physical,,,,
`;

const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`;

type RowPick = { on: boolean; choice: string };

function initialPicks(rows: PreviewRow[]) {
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

function RowItem({
  row,
  pick,
  igdbAvailable,
  onChange,
}: {
  row: PreviewRow;
  pick: RowPick;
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
  const meta = [platform, STATUS_LABELS[status]].filter(Boolean).join(" · ");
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

export function CsvImport() {
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [picks, setPicks] = useState<Record<number, RowPick>>({});
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const moved = useRef(false);
  const focusOnMount = useCallback((node: HTMLElement | null) => {
    if (!node || !moved.current) return;
    moved.current = false;
    node.focus();
  }, []);

  const chosen = preview?.rows.filter((row) => row.row && !row.duplicate && picks[row.rowNumber]?.on) ?? [];
  const undecided = chosen.filter((row) => !picks[row.rowNumber].choice && row.match.kind === "ambiguous").length;
  const invalid = preview?.rows.filter((row) => !row.row).length ?? 0;

  function read(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const response = await previewCsvImport(formData);
      setError(response.ok ? null : response.error);
      if (!response.ok) return;
      moved.current = true;
      setPreview(response.data);
      setPicks(initialPicks(response.data.rows));
    });
  }

  function confirm() {
    const input = chosen.map((row) => {
      const choice = picks[row.rowNumber].choice;
      return { row: row.row!, igdbId: choice && choice !== "manual" ? Number(choice) : null };
    });
    startTransition(async () => {
      const response = await confirmCsvImport(input);
      setError(response.ok ? null : response.error);
      if (!response.ok) return;
      moved.current = true;
      setResult(response.data);
    });
  }

  function reset() {
    moved.current = true;
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <section aria-labelledby="csv-import-title" className="flex flex-col gap-4 rounded-card surface p-5 text-text">
      <div className="flex flex-col gap-1">
        <h2 id="csv-import-title" className="font-label text-xs tracking-[0.08em] text-muted uppercase">
          Planilha (CSV)
        </h2>
        <p className="text-sm text-muted">
          Traga sua lista de uma planilha ou de outro app. Só o título é obrigatório e jogos repetidos são pulados.{" "}
          <a href={TEMPLATE_HREF} download="save-state-modelo.csv" className="text-text underline underline-offset-2">
            Baixar modelo
          </a>
        </p>
      </div>

      {result ? (
        <div role="status" className="flex flex-col gap-3">
          <p ref={focusOnMount} tabIndex={-1} className="text-sm outline-none">
            {result.imported} {result.imported === 1 ? "jogo importado" : "jogos importados"}
            {result.skipped > 0 && `, ${result.skipped} ${result.skipped === 1 ? "pulado" : "pulados"} por já existir`}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/library"
              className="inline-flex min-h-11 press items-center rounded-control bg-accent-fill px-4 text-sm font-medium text-accent-fill-contrast"
            >
              Ver biblioteca
            </Link>
            <Button variant="secondary" onClick={reset}>
              Importar outro arquivo
            </Button>
          </div>
        </div>
      ) : preview ? (
        <div className="flex flex-col gap-3">
          <p ref={focusOnMount} tabIndex={-1} className="text-sm text-muted outline-none">
            {chosen.length} de {preview.rows.length} {preview.rows.length === 1 ? "linha" : "linhas"} para importar
            {invalid > 0 && ` · ${invalid} com erro`}
          </p>
          {!preview.igdbAvailable && (
            <p className="text-sm">
              IGDB indisponível agora: os jogos entram como cadastro manual, sem capa e sem dados do catálogo.
            </p>
          )}
          <fieldset disabled={pending} className="min-w-0">
            <legend className="sr-only">Linhas do arquivo</legend>
            <ul className="flex flex-col gap-2">
              {preview.rows.map((row) => (
                <RowItem
                  key={row.rowNumber}
                  row={row}
                  igdbAvailable={preview.igdbAvailable}
                  pick={picks[row.rowNumber]}
                  onChange={(next) =>
                    setPicks((current) => ({ ...current, [row.rowNumber]: { ...current[row.rowNumber], ...next } }))
                  }
                />
              ))}
            </ul>
          </fieldset>
          {undecided > 0 && (
            <p className="text-sm">
              Escolha o jogo certo em {undecided} {undecided === 1 ? "linha" : "linhas"} ou desmarque.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={confirm} disabled={pending || chosen.length === 0 || undecided > 0}>
              {pending ? "Importando…" : `Importar ${chosen.length}`}
            </Button>
            <Button variant="secondary" onClick={reset} disabled={pending}>
              Trocar arquivo
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={read} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex flex-1 flex-col gap-1.5 text-sm">
            Arquivo CSV
            <input
              ref={focusOnMount}
              type="file"
              name="file"
              accept=".csv,text/csv"
              required
              className="min-h-11 w-full rounded-control border border-border-strong bg-surface-solid text-sm text-muted file:mr-3 file:min-h-11 file:border-0 file:bg-surface-raised file:px-4 file:text-text"
            />
          </label>
          <Button type="submit" disabled={pending} className="sm:self-end">
            {pending ? "Lendo…" : "Ver prévia"}
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}
    </section>
  );
}
