"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { confirmCsvImport, previewCsvImport, type CsvPreview } from "../actions";
import { RowItem, initialPicks, type RowPick } from "./preview-row";
import { usePhaseFocus } from "./use-phase-focus";

const TEMPLATE = `title,platform,status,rating,platinum,ownership,started_on,finished_on,hours,review
Hollow Knight,Switch,completed,9.5,yes,digital,2024-02-01,2024-03,42,"Hard, but fair."
Hades,PC,playing,,,digital|subscription,10/05/2025,,12.5,
Pokémon Red,Game Boy,backlog,,,physical,,,,
`;

const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`;

export function CsvImport() {
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [picks, setPicks] = useState<Record<number, RowPick>>({});
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { movedRef, focusOnMount } = usePhaseFocus();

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
      movedRef.current = true;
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
      movedRef.current = true;
      setResult(response.data);
    });
  }

  function reset() {
    movedRef.current = true;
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
