"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatHours } from "@/features/playthroughs/lib";
import { confirmSteamImport, previewSteamImport, syncSteam, type SteamPreview } from "../actions";
import { RowItem, initialPicks, type RowPick } from "./preview-row";
import { usePhaseFocus } from "./use-phase-focus";

const CONFIRM_BATCH = 500;

type Result = { imported: number; skipped: number; updated: number; syncFailed: boolean };

function steamHours(minutes: number) {
  return minutes > 0 ? `${formatHours(minutes / 60)} na Steam` : "nunca jogado";
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function PrivacyHelp({ focusRef }: { focusRef: (node: HTMLElement | null) => void }) {
  return (
    <div
      ref={focusRef}
      tabIndex={-1}
      role="status"
      className="flex flex-col gap-1 rounded-control border border-border px-3 py-2 text-sm outline-none"
    >
      <p className="font-medium">Nenhum jogo encontrado nesse perfil.</p>
      <p className="text-muted">
        Na Steam, vá em Perfil → Editar perfil → Privacidade e deixe “Meu perfil” e “Detalhes de jogos” como Público.
        Desmarque “Sempre manter meu tempo total de jogo privado” e tente de novo.
      </p>
    </div>
  );
}

export function SteamImport({ steamId }: { steamId: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(!steamId);
  const [preview, setPreview] = useState<SteamPreview | null>(null);
  const [picks, setPicks] = useState<Record<number, RowPick>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { movedRef, focusOnMount } = usePhaseFocus();

  const rows = preview?.kind === "ready" ? preview.rows : [];
  const selectable = rows.filter((row) => !row.duplicate);
  const chosen = selectable.filter((row) => picks[row.rowNumber]?.on);
  const undecided = chosen.filter((row) => !picks[row.rowNumber].choice && row.match.kind === "ambiguous").length;

  function show(response: Awaited<ReturnType<typeof syncSteam>>) {
    setError(response.ok ? null : response.error);
    if (!response.ok) return;
    movedRef.current = true;
    setPreview(response.data);
    if (response.data.kind === "ready") setPicks(initialPicks(response.data.rows));
  }

  function read(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const profile = String(new FormData(event.currentTarget).get("profile") ?? "");
    startTransition(async () => {
      const response = await previewSteamImport({ profile });
      show(response);
      if (!response.ok) return;
      setEditing(false);
      router.refresh();
    });
  }

  function sync() {
    startTransition(async () => show(await syncSteam()));
  }

  function confirm() {
    const input = chosen.map((row) => {
      const choice = picks[row.rowNumber].choice;
      return {
        row: row.row!,
        igdbId: choice && choice !== "manual" ? Number(choice) : null,
        appid: row.appid,
        minutes: row.minutes,
      };
    });
    startTransition(async () => {
      const total: Result = {
        imported: 0,
        skipped: 0,
        updated: preview?.kind === "ready" ? preview.updated : 0,
        syncFailed: false,
      };
      for (let start = 0; start < input.length; start += CONFIRM_BATCH) {
        const response = await confirmSteamImport(input.slice(start, start + CONFIRM_BATCH));
        if (!response.ok) {
          setError(
            total.imported > 0
              ? `${response.error} (${plural(total.imported, "jogo", "jogos")} já importados)`
              : response.error,
          );
          return;
        }
        total.imported += response.data.imported;
        total.skipped += response.data.skipped;
      }
      const synced = await syncSteam();
      if (synced.ok && synced.data.kind === "ready") total.updated += synced.data.updated;
      total.syncFailed = !synced.ok;
      setError(null);
      movedRef.current = true;
      setResult(total);
    });
  }

  function reset() {
    movedRef.current = true;
    setPreview(null);
    setResult(null);
    setError(null);
  }

  function toggleAll(on: boolean) {
    setPicks((current) => ({
      ...current,
      ...Object.fromEntries(selectable.map((row) => [row.rowNumber, { ...current[row.rowNumber], on }])),
    }));
  }

  return (
    <section aria-labelledby="steam-import-title" className="flex flex-col gap-4 rounded-card surface p-5 text-text">
      <div className="flex flex-col gap-1">
        <h2 id="steam-import-title" className="font-label text-xs tracking-[0.08em] text-muted uppercase">
          Steam
        </h2>
        <p className="text-sm text-muted">
          Traga sua biblioteca da Steam com as horas jogadas. O perfil e os detalhes de jogos precisam estar públicos.
        </p>
      </div>

      {result ? (
        <div role="status" className="flex flex-col gap-3">
          <p ref={focusOnMount} tabIndex={-1} className="text-sm outline-none">
            {plural(result.imported, "jogo importado", "jogos importados")}
            {result.skipped > 0 && `, ${plural(result.skipped, "pulado", "pulados")} por já existir`}
            {result.updated > 0 && `, ${result.updated} com horas atualizadas`}.
          </p>
          {result.syncFailed && <p className="text-sm">Horas não atualizadas. Use Sincronizar de novo.</p>}
          <div className="flex flex-wrap gap-2">
            <Link
              href="/library"
              className="inline-flex min-h-11 press items-center rounded-control bg-accent-fill px-4 text-sm font-medium text-accent-fill-contrast"
            >
              Ver biblioteca
            </Link>
            <Button variant="secondary" onClick={reset}>
              Voltar
            </Button>
          </div>
        </div>
      ) : preview?.kind === "empty" ? (
        <div className="flex flex-col gap-3">
          <PrivacyHelp focusRef={focusOnMount} />
          <Button variant="secondary" onClick={reset} className="self-start">
            Tentar de novo
          </Button>
        </div>
      ) : preview ? (
        <div className="flex flex-col gap-3">
          <p ref={focusOnMount} tabIndex={-1} className="text-sm text-muted outline-none">
            {selectable.length === 0
              ? "Nenhum jogo novo na Steam"
              : `${chosen.length} de ${plural(selectable.length, "jogo novo", "jogos novos")} para importar`}
            {preview.updated > 0 && ` · ${plural(preview.updated, "jogo", "jogos")} com horas atualizadas`}
          </p>
          {!preview.igdbAvailable && (
            <p className="text-sm">
              IGDB indisponível agora: os jogos entram como cadastro manual, sem capa e sem dados do catálogo.
            </p>
          )}
          <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3">
            <legend className="sr-only">Jogos da Steam</legend>
            {selectable.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => toggleAll(true)}>
                  Marcar todos
                </Button>
                <Button variant="ghost" onClick={() => toggleAll(false)}>
                  Desmarcar todos
                </Button>
              </div>
            )}
            {rows.length > 0 && (
              <ul className="flex flex-col gap-2">
                {rows.map((row) => (
                  <RowItem
                    key={row.rowNumber}
                    row={row}
                    igdbAvailable={preview.igdbAvailable}
                    pick={picks[row.rowNumber]}
                    detail={steamHours(row.minutes)}
                    onChange={(next) =>
                      setPicks((current) => ({ ...current, [row.rowNumber]: { ...current[row.rowNumber], ...next } }))
                    }
                  />
                ))}
              </ul>
            )}
          </fieldset>
          {undecided > 0 && (
            <p className="text-sm">Escolha o jogo certo em {plural(undecided, "linha", "linhas")} ou desmarque.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {selectable.length > 0 && (
              <Button onClick={confirm} disabled={pending || chosen.length === 0 || undecided > 0}>
                {pending ? "Importando…" : `Importar ${chosen.length}`}
              </Button>
            )}
            <Button variant="secondary" onClick={reset} disabled={pending}>
              {selectable.length > 0 ? "Cancelar" : "Voltar"}
            </Button>
          </div>
        </div>
      ) : editing || !steamId ? (
        <form onSubmit={read} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5 text-sm">
            Perfil da Steam
            <Input
              ref={focusOnMount}
              name="profile"
              required
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              placeholder="steamcommunity.com/id/seu-nome"
              aria-describedby="steam-profile-help"
            />
            <span id="steam-profile-help" className="text-xs text-muted">
              Link do perfil, nome personalizado ou SteamID64.
            </span>
          </label>
          <div className="flex flex-wrap gap-2 sm:mb-6">
            <Button type="submit" disabled={pending}>
              {pending ? "Buscando…" : "Ver prévia"}
            </Button>
            {steamId && (
              <Button
                variant="secondary"
                onClick={() => {
                  movedRef.current = true;
                  setEditing(false);
                }}
                disabled={pending}
              >
                Cancelar
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex min-w-0 flex-col text-sm">
            <span className="font-label text-xs text-muted">Conta conectada</span>
            <span className="truncate font-medium">{steamId}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button ref={focusOnMount} onClick={sync} disabled={pending}>
              {pending ? "Sincronizando…" : "Sincronizar de novo"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                movedRef.current = true;
                setEditing(true);
              }}
              disabled={pending}
            >
              Trocar perfil
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}
    </section>
  );
}
