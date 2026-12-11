"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { GameCover } from "@/features/library/components/game-cover";
import { cn } from "@/lib/cn";
import type { CoverPreference } from "@/types/database";
import { saveWrappedPicks, setWrappedCover } from "../actions";
import type { Wrapped } from "../lib";

const TOP_SIZE = 5;

function EditorForm({ wrapped, onDone }: { wrapped: Wrapped; onDone: () => void }) {
  const [ids, setIds] = useState(wrapped.topFive.map((game) => game.id));
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = new Map(wrapped.played.map((game) => [game.id, game]));
  const options = wrapped.played
    .filter((game) => !ids.includes(game.id))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  function move(from: number, to: number) {
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    setIds(next);
  }

  function savePicks(entryIds: string[]) {
    startTransition(async () => {
      const result = await saveWrappedPicks({ year: wrapped.year, entryIds });
      if (result.ok) onDone();
      else setMessage(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Ordem do top 5</h3>
        <ol className="flex flex-col gap-2">
          {ids.map((id, index) => {
            const game = byId.get(id);
            if (!game) return null;
            return (
              <li key={id} className="flex items-center gap-3 rounded-control bg-surface-raised p-2">
                <span className="w-6 text-center font-label text-sm font-bold">{index + 1}</span>
                <GameCover
                  title={game.title}
                  coverUrl={game.coverUrl}
                  customCoverPath={game.customCoverPath}
                  sizes="32px"
                  className="w-8 rounded-[4px]"
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{game.title}</span>
                <Button
                  variant="ghost"
                  className="w-11 px-0"
                  aria-label={`Subir ${game.title}`}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  className="w-11 px-0"
                  aria-label={`Descer ${game.title}`}
                  disabled={index === ids.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  ↓
                </Button>
                <Button
                  variant="ghost"
                  className="w-11 px-0"
                  aria-label={`Tirar ${game.title} do top 5`}
                  onClick={() => setIds(ids.filter((item) => item !== id))}
                >
                  ✕
                </Button>
              </li>
            );
          })}
        </ol>
        {ids.length < TOP_SIZE && options.length > 0 && (
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted">Adicionar jogo de {wrapped.year}</span>
            <select
              value=""
              onChange={(event) => event.target.value && setIds([...ids, event.target.value])}
              className="h-11 rounded-control border border-border-strong bg-surface-solid px-2 text-text"
            >
              <option value="">Escolha um jogo…</option>
              {options.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => savePicks(ids)} disabled={pending || ids.length === 0}>
          Salvar top 5
        </Button>
        <Button variant="secondary" onClick={() => savePicks([])} disabled={pending}>
          Voltar ao padrão
        </Button>
      </div>
      <p className="text-xs text-muted">O padrão ordena pela sua nota e depois pelas horas jogadas.</p>
      <span role="status" className="min-h-5 text-xs text-muted">
        {pending ? "Salvando…" : message}
      </span>
    </div>
  );
}

function CoverToggle({ initial }: { initial: CoverPreference }) {
  const [cover, setCover] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: CoverPreference) {
    if (next === cover) return;
    const previous = cover;
    setCover(next);
    setError(null);
    startTransition(async () => {
      const result = await setWrappedCover(next);
      if (!result.ok) {
        setCover(previous);
        setError(result.error);
      }
    });
  }

  const options: Array<[CoverPreference, string]> = [
    ["original", "Capa original"],
    ["custom", "Minha capa"],
  ];

  return (
    <>
      <div
        role="group"
        aria-label="Capas do top 5"
        aria-busy={pending}
        className="relative flex rounded-card border border-border bg-surface-raised p-[3px]"
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-[3px] left-[3px] w-28 rounded-control bg-surface-solid shadow-[0_1px_4px_rgb(0_0_0/0.22)] transition-transform duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
            cover === "custom" && "translate-x-full",
          )}
        />
        {options.map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={cover === value}
            disabled={pending}
            onClick={() => change(value)}
            className={cn(
              "relative min-h-11 w-28 text-[13px] font-semibold transition-colors",
              cover === value ? "text-text" : "text-muted",
            )}
          >
            {text}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="order-2 basis-full text-xs text-muted">
          {error}
        </p>
      )}
    </>
  );
}

export function TopFiveEditor({ wrapped, onOpenChange }: { wrapped: Wrapped; onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);

  function toggle(next: boolean) {
    setOpen(next);
    onOpenChange(next);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <CoverToggle initial={wrapped.cover} />
      <Button
        variant="secondary"
        className="wrapped-press order-1 ml-auto"
        aria-label="Editar top 5"
        onClick={() => toggle(true)}
      >
        Editar
      </Button>
      <Dialog open={open} title={`Seu top 5 de ${wrapped.year}`} onClose={() => toggle(false)}>
        <EditorForm wrapped={wrapped} onDone={() => toggle(false)} />
      </Dialog>
    </div>
  );
}
