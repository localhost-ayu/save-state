"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmRetroMatches, previewRetroSync, saveRetroAccount, type RetroPreview } from "../actions";
import type { MatchEntry } from "../lib";
import { RetroAwardBadge } from "./retro-award";

const MORE = "more";

type PreviewRow = RetroPreview["rows"][number];

function entryLabel({ title, platform, platforms }: MatchEntry) {
  const where = platform ?? platforms.slice(0, 3).join(", ");
  return where ? `${title} · ${where}` : title;
}

function Section({
  title,
  headingRef,
  children,
}: {
  title: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-card surface p-5 text-text">
      <h2
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="font-label text-xs tracking-[0.08em] text-muted uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function MatchRow({
  row: { game, suggestions },
  entries,
  value,
  taken,
  onChange,
}: {
  row: PreviewRow;
  entries: MatchEntry[];
  value: string;
  taken: Set<string>;
  onChange: (entryId: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const suggested = new Set(suggestions.map(({ entry }) => entry.id));
  const others = showAll ? entries.filter(({ id }) => !suggested.has(id)) : [];
  const option = (entry: MatchEntry, note = "") => (
    <option key={entry.id} value={entry.id} disabled={entry.id !== value && taken.has(entry.id)}>
      {entryLabel(entry) + note}
    </option>
  );

  return (
    <li className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-medium">{game.title}</span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {game.console_name} · {game.earned}/{game.total} conquistas
          <RetroAwardBadge award={game.award} />
        </span>
      </div>
      <label className="flex flex-col gap-1 text-xs text-muted sm:w-72">
        Jogo da biblioteca
        <select
          value={value}
          onChange={(event) => {
            if (event.target.value === MORE) setShowAll(true);
            else onChange(event.target.value);
          }}
          className="h-11 rounded-control border border-border-strong bg-surface-solid px-2 text-sm text-text"
        >
          <option value="">Não vincular</option>
          {suggestions.map(({ entry, exact }) => option(entry, exact ? "" : " (outro console)"))}
          {showAll ? others.map((entry) => option(entry)) : <option value={MORE}>Escolher outro jogo…</option>}
        </select>
      </label>
    </li>
  );
}

export function RetroSettings({ username, entries }: { username: string | null; entries: MatchEntry[] }) {
  const [saved, setSaved] = useState(username);
  const [draft, setDraft] = useState(username ?? "");
  const [preview, setPreview] = useState<RetroPreview | null>(null);
  const [choices, setChoices] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [syncing, startSync] = useTransition();
  const [linking, startLink] = useTransition();
  const pending = saving || syncing || linking;
  const syncButton = useRef<HTMLButtonElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef<"sync" | "preview" | null>(null);

  useEffect(() => {
    if (pending || !focusNext.current) return;
    (focusNext.current === "sync" ? syncButton : previewHeading).current?.focus();
    focusNext.current = null;
  }, [pending, preview]);

  const matches = Object.entries(choices)
    .filter(([, entryId]) => entryId)
    .map(([raGameId, entryId]) => ({ raGameId: Number(raGameId), entryId }));
  const taken = new Set(matches.map(({ entryId }) => entryId));
  const suggestedRows = preview?.rows.filter(({ suggestions }) => suggestions.length > 0) ?? [];
  const unmatchedRows = preview?.rows.filter(({ suggestions }) => suggestions.length === 0) ?? [];

  function run(start: typeof startSave, task: () => Promise<void>) {
    setError(null);
    setMessage(null);
    start(task);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(startSave, async () => {
      const result = await saveRetroAccount({ username: draft });
      if (!result.ok) return setError(result.error);
      setSaved(result.data.username);
      setDraft(result.data.username);
      setPreview(null);
      setMessage(`Conta ${result.data.username} salva. Agora é só sincronizar.`);
    });
  }

  function sync() {
    run(startSync, async () => {
      const result = await previewRetroSync();
      if (!result.ok) return setError(result.error);
      const { synced, linked, rows } = result.data;
      setPreview(rows.length > 0 ? result.data : null);
      if (rows.length > 0) focusNext.current = "preview";
      const used = new Set<string>();
      setChoices(
        Object.fromEntries(
          rows.map(({ game, suggestions }) => {
            const pick = suggestions.find(({ entry, exact }) => exact && !used.has(entry.id))?.entry.id ?? "";
            if (pick) used.add(pick);
            return [game.ra_game_id, pick];
          }),
        ),
      );
      if (rows.length === 0)
        setMessage(
          synced === 0
            ? "Nenhum jogo com conquistas encontrado nessa conta."
            : `${synced} jogos sincronizados. ${linked} já estão ligados à sua biblioteca.`,
        );
    });
  }

  function confirm() {
    run(startLink, async () => {
      const result = await confirmRetroMatches(matches);
      if (!result.ok) return setError(result.error);
      focusNext.current = "sync";
      setPreview(null);
      setChoices({});
      setMessage(
        result.data.linked === 1
          ? "1 jogo ligado à sua biblioteca."
          : `${result.data.linked} jogos ligados à sua biblioteca.`,
      );
    });
  }

  function dismiss() {
    focusNext.current = "sync";
    setPreview(null);
  }

  function choose(raGameId: number) {
    return (entryId: string) => setChoices((current) => ({ ...current, [raGameId]: entryId }));
  }

  const list = (rows: PreviewRow[]) => (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <MatchRow
          key={row.game.ra_game_id}
          row={row}
          entries={entries}
          value={choices[row.game.ra_game_id] ?? ""}
          taken={taken}
          onChange={choose(row.game.ra_game_id)}
        />
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-6">
      <Section title="Conta">
        <p className="max-w-prose text-sm text-muted">
          Informe só o seu usuário do RetroAchievements, sem senha. A gente lê o progresso público de conquistas de cada
          jogo (quantas você ganhou, o total e se o jogo foi zerado ou masterizado). Nada é publicado na sua conta de
          lá.
        </p>
        <form onSubmit={save} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5 text-sm">
            Usuário do RetroAchievements
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={64}
            />
          </label>
          <Button type="submit" disabled={pending || draft.trim() === "" || draft.trim() === saved}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </form>
      </Section>

      <Section title="Sincronizar">
        <p className="max-w-prose text-sm text-muted">
          O progresso fica guardado aqui, mas só aparece num jogo da sua biblioteca depois que você confirmar o vínculo.
          Masterizar um jogo não marca platina sozinho: você decide na página do jogo.
        </p>
        <Button ref={syncButton} className="self-start" disabled={pending || !saved} onClick={sync}>
          {syncing ? "Sincronizando…" : "Sincronizar"}
        </Button>
        {!saved && <p className="text-sm text-muted">Salve seu usuário antes de sincronizar.</p>}
      </Section>

      {preview && (
        <Section title="Confirmar vínculos" headingRef={previewHeading}>
          <p className="max-w-prose text-sm text-muted">
            {preview.synced} jogos sincronizados, {preview.linked} já ligados. Confira as sugestões abaixo: escolha o
            jogo da sua biblioteca ou deixe em &quot;Não vincular&quot;.
          </p>
          {suggestedRows.length > 0 ? (
            list(suggestedRows)
          ) : (
            <p className="text-sm text-muted">Nenhuma sugestão por título e console.</p>
          )}
          {unmatchedRows.length > 0 && (
            <details className="rounded-control border border-border">
              <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm">
                {unmatchedRows.length} jogos sem sugestão
              </summary>
              <div className="px-3">{list(unmatchedRows)}</div>
            </details>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled={pending || matches.length === 0} onClick={confirm}>
              {linking ? "Ligando…" : matches.length === 1 ? "Ligar 1 jogo" : `Ligar ${matches.length} jogos`}
            </Button>
            <Button variant="ghost" disabled={pending} onClick={dismiss}>
              Agora não
            </Button>
          </div>
        </Section>
      )}

      <div role="status" className="contents">
        {message && (
          <p className="self-start rounded-control scrim px-3 py-2 text-sm font-medium text-page">{message}</p>
        )}
      </div>
      {error && (
        <p role="alert" className="self-start rounded-control scrim px-3 py-2 text-sm font-medium text-page">
          {error}
        </p>
      )}
    </div>
  );
}
