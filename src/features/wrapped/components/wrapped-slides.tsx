"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { GameCover } from "@/features/library/components/game-cover";
import { PlatinumTrophy } from "@/features/library/components/platinum-trophy";
import { prefersReducedMotion } from "@/features/motion/motion.config";
import { formatHours } from "@/features/playthroughs/lib";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import type { Wrapped, WrappedGame } from "../lib";
import type { WrappedPage } from "../queries";
import { WrappedShare } from "./wrapped-share";

type Profile = WrappedPage["profile"];

export type SlideOptions = {
  wrapped: Wrapped;
  profile: Profile;
  linkGames: boolean;
  paused: boolean;
  topFiveAction?: ReactNode;
  closing?: ReactNode;
};

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const DIGITS = "01234567890123456789".split("");
const MONTH_STEP_MS = 1400;

const title = "font-display text-[2rem] leading-[1.1] font-bold";
const label = "font-label text-[11px] leading-none font-semibold tracking-[0.08em] uppercase";
const card = "rounded-card border border-border bg-surface-raised";

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const fmt = (value: number) => numberFormat.format(value);

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function shortMonth(date: string) {
  return MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3).toLowerCase();
}

function shortDate(date: string) {
  return `${Number(date.slice(8, 10))} de ${shortMonth(date)}`;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  window.addEventListener("save-state:preference", onChange);
  return () => {
    query.removeEventListener("change", onChange);
    window.removeEventListener("save-state:preference", onChange);
  };
}

function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
}

function SaveIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M8 3v5h7V3M7 21v-7h10v7" />
    </svg>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className={cn("size-4", className)}
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function Cover({
  game,
  sizes,
  className,
  withTitle = false,
}: {
  game: WrappedGame;
  sizes: string;
  className: string;
  withTitle?: boolean;
}) {
  if (!game.coverUrl && !game.customCoverPath) {
    return (
      <div
        className={cn(
          "flex aspect-[3/4] shrink-0 flex-col border border-dashed border-border-strong bg-surface-raised p-1.5 text-muted",
          withTitle ? "justify-between" : "items-center justify-center",
          className,
        )}
      >
        <SaveIcon className={withTitle ? "size-4" : "size-1/3 max-w-7"} />
        {withTitle && (
          <span className="line-clamp-3 text-[9px] leading-[1.15] font-semibold break-words text-text">
            {game.title}
          </span>
        )}
      </div>
    );
  }
  return (
    <GameCover
      title={game.title}
      coverUrl={game.coverUrl}
      customCoverPath={game.customCoverPath}
      platform={game.platform}
      sizes={sizes}
      className={className}
    />
  );
}

/** Each digit spins through a 0–9 strip twice before landing; screen readers get the plain value. */
function Roll({ value }: { value: string }) {
  const chars = value.split("");
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex h-[1em] overflow-hidden leading-none tabular-nums">
        {chars.map((char, index) =>
          /\d/.test(char) ? (
            <span
              key={index}
              className="wrapped-roll flex flex-col"
              style={{
                transform: `translateY(-${10 + Number(char)}em)`,
                animationDelay: `${180 + (chars.length - 1 - index) * 110}ms`,
              }}
            >
              {DIGITS.map((digit, position) => (
                <span key={position}>{digit}</span>
              ))}
            </span>
          ) : (
            <span key={index}>{char}</span>
          ),
        )}
      </span>
    </>
  );
}

export function Avatar({ profile, className }: { profile: Profile; className: string }) {
  const name = profile.displayName ?? profile.username;
  return (
    <span
      className={`flex shrink-0 overflow-hidden rounded-full bg-accent-fill text-accent-fill-contrast ${className}`}
    >
      {profile.avatarPath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(profile.avatarPath)} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="m-auto font-display font-bold">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function Opening({ wrapped, profile }: SlideOptions) {
  return (
    <div className="wrapped-in flex flex-1 flex-col justify-center gap-7">
      <div className="wrapped-drop @container relative size-[min(13.75rem,30dvh)] self-center">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
          <path
            d="M12 4h66l14 14v70a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
            className="fill-surface-solid stroke-text"
            strokeWidth="2"
          />
          <rect
            x="28"
            y="4"
            width="40"
            height="24"
            rx="2"
            className="fill-surface-raised stroke-text"
            strokeWidth="2"
          />
          <rect x="54" y="8" width="8" height="16" rx="1" className="fill-text" />
          <rect x="18" y="44" width="64" height="44" rx="3" className="fill-accent-fill" />
        </svg>
        <span
          aria-hidden="true"
          className="absolute top-[44%] left-[18%] flex h-[44%] w-[64%] flex-col items-center justify-center text-accent-fill-contrast"
        >
          <span className="font-label text-[4.5cqw] leading-none font-semibold tracking-[0.16em]">MEMORY CARD</span>
          <span className="mt-[3cqw] font-display text-[20cqw] leading-none font-bold">{wrapped.year}</span>
        </span>
      </div>
      <div>
        <p className="font-label text-xs leading-none font-semibold tracking-[0.1em] text-accent-text uppercase">
          Retrospectiva {wrapped.year}
        </p>
        <h2 className="mt-2.5 font-display text-[2.5rem] leading-[1.05] font-bold break-words">
          {profile.displayName ?? profile.username}, seu ano de jogos foi salvo.
        </h2>
        <p className="mt-3.5 text-[17px] leading-[1.45] text-muted">
          Vamos carregar o arquivo e ver o que ficou gravado.
        </p>
      </div>
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
        Toque para continuar
        <Chevron className="wrapped-nudge" />
      </p>
    </div>
  );
}

function Stats({ wrapped }: SlideOptions) {
  const { counts, hours } = wrapped;
  const favorites = [
    { label: "Plataforma favorita", favorite: wrapped.topPlatform },
    { label: "Gênero favorito", favorite: wrapped.topGenre },
  ].filter((item) => item.favorite !== null);

  return (
    <div className="wrapped-in flex flex-col gap-3">
      <h2 className={cn(title, "mb-2")}>Seu ano em números</h2>
      <div className="rounded-card bg-accent-fill p-5 text-accent-fill-contrast shadow-[0_14px_36px_rgb(0_0_0/0.28)]">
        <h3 className={label}>Horas jogadas</h3>
        <p className="mt-3 flex items-baseline font-display text-[4rem] leading-none font-bold">
          <Roll value={fmt(hours)} />
          <span className="text-[1.75rem]">&nbsp;h</span>
        </p>
        <p className="mt-2 text-[15px] leading-[1.4] font-medium">
          {hours >= 24
            ? `≈ ${fmt(hours / 24)} dias inteiros de jogo`
            : hours > 0
              ? "Cada hora contou."
              : "Nenhuma hora registrada."}
        </p>
      </div>
      <div className="flex gap-3">
        <div className={cn(card, "flex-1 p-4")}>
          <h3 className={cn(label, "text-muted")}>Finalizados</h3>
          <p className="mt-3 flex font-display text-[2.75rem] leading-none font-bold">
            <Roll value={String(counts.finished)} />
          </p>
          <p className="mt-1.5 text-[13px] leading-[1.4] text-muted">de {plural(counts.played, "jogado", "jogados")}</p>
        </div>
        <div className={cn(card, "flex-1 p-4")}>
          <h3 className={cn(label, "text-muted")}>Platinas</h3>
          <p className="mt-3 flex items-center gap-2 font-display text-[2.75rem] leading-none font-bold">
            <span aria-hidden="true">
              <PlatinumTrophy className="size-7 text-platinum" />
            </span>
            <Roll value={String(counts.platinums)} />
          </p>
          <p className="mt-1.5 text-[13px] leading-[1.4] text-muted">
            {counts.platinums > 0 ? "troféus de platina" : "nenhuma ainda"}
          </p>
        </div>
      </div>
      {favorites.length > 0 && (
        <div className="flex gap-3">
          {favorites.map(({ label: name, favorite }) => (
            <div key={name} className={cn(card, "min-w-0 flex-1 p-4")}>
              <h3 className={cn(label, "text-muted")}>{name}</h3>
              <p className="mt-3 line-clamp-2 font-display text-[1.625rem] leading-[1.1] font-bold break-words">
                {favorite?.name}
              </p>
              <p className="mt-1.5 text-[13px] leading-[1.4] text-muted">
                {favorite && plural(favorite.games, "jogo", "jogos")}
                {favorite && favorite.hours > 0 && ` · ${formatHours(favorite.hours)}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Timeline({ wrapped, paused }: SlideOptions) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const hours = wrapped.hoursByMonth;
  const max = Math.max(...hours);
  const peak = max > 0 ? hours.indexOf(max) : -1;
  const month = picked ?? (reduced ? Math.max(peak, 0) : step);
  const inMonth = (date: string | null, index: number) => Number(date?.slice(5, 7)) === index + 1;
  const finishedIn = (index: number) => wrapped.finished.filter((game) => inMonth(game.finishedOn, index));
  const startedIn = (index: number) =>
    wrapped.played.filter((game) => inMonth(game.startedOn, index) && !inMonth(game.finishedOn, index));

  useEffect(() => {
    if (reduced || paused || picked !== null || step >= 11) return;
    const timer = setTimeout(() => setStep((current) => current + 1), MONTH_STEP_MS);
    return () => clearTimeout(timer);
  }, [reduced, paused, picked, step]);

  return (
    <div className="wrapped-in flex flex-1 flex-col gap-4">
      <div>
        <h2 className={title}>Mês a mês</h2>
        <p className="mt-1.5 text-[15px] leading-[1.4] text-muted">
          {fmt(wrapped.hours)} h em 12 meses · {plural(wrapped.counts.finished, "finalizado", "finalizados")}
        </p>
      </div>
      <div className={cn(card, "shrink-0 overflow-hidden")}>
        <ol
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${month * 100}%)` }}
        >
          {MONTHS.map((name, index) => {
            const finished = finishedIn(index);
            const started = startedIn(index);
            const games = [...finished, ...started];
            const summary = [
              finished.length > 0 && plural(finished.length, "finalizado", "finalizados"),
              started.length > 0 && plural(started.length, "iniciado", "iniciados"),
            ].filter(Boolean);
            const shown = games.slice(0, games.length > 4 ? 3 : 4);
            return (
              <li key={name} aria-current={index === month ? "true" : undefined} className="w-full shrink-0 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-[1.875rem] leading-none font-bold">{name}</h3>
                  <span className="font-label text-[13px] leading-none font-semibold text-text">
                    {fmt(hours[index])} h
                  </span>
                </div>
                <p className="mt-3.5 text-sm leading-[1.3] text-muted">
                  {summary.length > 0
                    ? summary.join(" · ")
                    : wrapped.played.length > 0
                      ? "Nenhum jogo finalizado ou iniciado"
                      : "Nenhum jogo finalizado"}
                </p>
                <div className="mt-3.5 flex h-[5.25rem] items-stretch gap-2">
                  {shown.map((game) => (
                    <Cover key={game.id} game={game} sizes="66px" withTitle className="h-full w-auto rounded-control" />
                  ))}
                  {games.length > shown.length && (
                    <span className="flex w-[3.375rem] shrink-0 items-center justify-center rounded-control bg-accent-fill font-display text-xl font-bold text-accent-fill-contrast">
                      <span className="sr-only">e mais </span>+{games.length - shown.length}
                    </span>
                  )}
                  {games.length === 0 && (
                    <span className="flex flex-1 items-center justify-center rounded-control border border-dashed border-border text-[13px] text-muted">
                      Mês de pausa
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-auto">
        <div className="flex h-40 items-end">
          {hours.map((value, index) => (
            <button
              key={MONTHS[index]}
              type="button"
              aria-label={`${MONTHS[index]}: ${fmt(value)} h${index === peak ? ", mês de pico" : ""}`}
              aria-pressed={index === month}
              onClick={() => setPicked(index)}
              className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-2 px-0.5"
            >
              {index === peak && (
                <span
                  aria-hidden="true"
                  className="size-[7px] self-center rounded-full bg-accent-text shadow-[0_0_0_3px_var(--border)]"
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "block origin-bottom rounded-[4px] transition-[height,background-color,transform] duration-500 group-active:scale-x-[1.18] group-active:scale-y-[0.88] motion-reduce:transition-none motion-reduce:group-active:scale-100",
                  index === month ? "bg-accent-fill" : "bg-border-strong",
                )}
                style={{ height: `${Math.max(4, Math.round((value / Math.max(max, 1)) * 120))}px` }}
              />
              <span
                aria-hidden="true"
                className={cn(
                  "text-center font-label text-[11px] leading-none font-semibold",
                  index === month ? "text-text" : "text-muted",
                )}
              >
                {MONTHS[index][0]}
              </span>
            </button>
          ))}
        </div>
        <div aria-hidden="true" className="relative mt-2.5 h-[3px] rounded-full bg-border">
          <span
            className="absolute -top-[3px] h-[9px] w-1/12 rounded-full bg-accent-fill transition-[left] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
            style={{ left: `${(month / 12) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function stagger(index: number) {
  return { animationDelay: `${120 + index * 70}ms` };
}

function Pips({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="flex gap-[3px]">
      {Array.from({ length: 10 }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 w-2.5 rounded-[2px]",
            index + 1 <= value
              ? "bg-accent-text"
              : index + 0.5 === value
                ? "bg-[linear-gradient(90deg,var(--accent-text)_50%,var(--border-strong)_50%)]"
                : "bg-border-strong",
          )}
        />
      ))}
    </span>
  );
}

function Highlights({ wrapped }: SlideOptions) {
  const { longest, highestRated, firstFinished, lastFinished } = wrapped;
  const items = [
    longest && { label: "Mais longo", game: longest, value: formatHours(longest.hours) },
    highestRated?.rating != null && {
      label: "Maior nota",
      game: highestRated,
      value: fmt(highestRated.rating),
      rating: highestRated.rating,
    },
    firstFinished?.finishedOn && {
      label: "Primeiro do ano",
      game: firstFinished,
      value: shortDate(firstFinished.finishedOn),
    },
    lastFinished?.finishedOn && {
      label: "Último do ano",
      game: lastFinished,
      value: shortDate(lastFinished.finishedOn),
    },
  ].filter((item) => !!item);

  return (
    <div className="wrapped-in flex flex-col gap-3">
      <h2 className={cn(title, "mb-2")}>Destaques do ano</h2>
      <ul className="flex flex-wrap gap-3">
        {items.map((item, index) => (
          <li
            key={item.label}
            className={cn(card, "wrapped-stagger flex w-[calc(50%-0.375rem)] flex-col gap-2.5 p-3.5")}
            style={stagger(index)}
          >
            <span className={cn(label, "text-muted")}>{item.label}</span>
            <Cover game={item.game} sizes="72px" className="w-[4.5rem] rounded-control" />
            <span className="line-clamp-2 h-[2.5em] text-[15px] leading-[1.25] font-semibold break-words">
              {item.game.title}
            </span>
            <span className="font-display text-2xl leading-none font-bold text-accent-text">
              {item.value}
              {"rating" in item && <span className="sr-only"> de 10</span>}
            </span>
            {"rating" in item && item.rating !== undefined && <Pips value={item.rating} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Reviews({ wrapped, linkGames }: SlideOptions) {
  const count = wrapped.reviews.length;
  return (
    <div className="wrapped-in flex min-h-0 flex-1 flex-col gap-4">
      <div>
        <h2 className={title}>Suas reviews</h2>
        <p className="mt-1.5 text-[15px] leading-[1.4] text-muted">
          {plural(count, "review", "reviews")} em {wrapped.year}
        </p>
      </div>
      <div
        role="region"
        aria-label={count > 1 ? "Reviews do ano, role para o lado" : "Review do ano"}
        tabIndex={0}
        data-wrapped-scroll=""
        className="-mx-6 flex min-h-0 flex-1 touch-pan-x snap-x snap-mandatory scroll-px-6 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-6"
      >
        {wrapped.reviews.map((review, index) => (
          <article
            key={review.game.id}
            className={cn(
              card,
              "wrapped-stagger flex w-[18.5rem] max-w-[calc(100%-1.5rem)] shrink-0 snap-start flex-col gap-3.5 p-[18px]",
            )}
            style={stagger(index)}
          >
            <Cover game={review.game} sizes="84px" className="w-[5.25rem] rounded-control" />
            <div>
              <h3 className="line-clamp-2 font-display text-[19px] leading-[1.2] font-bold break-words">
                {review.game.title}
              </h3>
              <p className="mt-1 font-label text-xs leading-[1.3] font-medium text-muted">
                {[
                  review.game.rating !== null && fmt(review.game.rating),
                  shortMonth(review.createdAt),
                  review.isPrivate && "privada",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <p className="line-clamp-8 text-[17px] leading-normal whitespace-pre-line">“{review.body}”</p>
            {linkGames && (
              <Link
                href={`/games/${review.game.id}` as Route}
                aria-label={`Ler review completa de ${review.game.title}`}
                className="wrapped-press mt-auto flex min-h-12 items-center justify-between rounded-card border border-border bg-surface-solid px-3.5 text-sm font-semibold"
              >
                Ler review completa
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  className="size-[18px]"
                >
                  <path d="M7 17L17 7M9 7h8v8" />
                </svg>
              </Link>
            )}
          </article>
        ))}
      </div>
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted">
        {count > 1 ? (
          <>
            Arraste para ver as outras
            <Chevron className="wrapped-nudge" />
          </>
        ) : (
          "Sua única review do ano"
        )}
      </p>
    </div>
  );
}

function TopFive({ wrapped, topFiveAction }: SlideOptions) {
  const [first, ...rest] = wrapped.topFive;
  const empty = Array.from({ length: Math.max(0, 4 - rest.length) }, (_, index) => rest.length + index + 2);

  return (
    <div className="wrapped-in flex flex-col gap-3">
      <h2 className={title}>Seu top 5</h2>
      {topFiveAction}
      <ol className="flex flex-col gap-3">
        <li className="flex gap-4 rounded-card border-2 border-accent-text bg-surface-raised p-4 shadow-[0_12px_32px_rgb(0_0_0/0.25)]">
          <Cover game={first} sizes="108px" className="w-[6.75rem] rounded-control" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span aria-hidden="true" className="font-display text-[3.25rem] leading-none font-bold text-accent-text">
              #1
            </span>
            <span className="mt-2 line-clamp-3 font-display text-[19px] leading-[1.2] font-bold break-words">
              {first.title}
            </span>
            {first.rating !== null && (
              <span className="mt-auto pt-2 font-label text-sm leading-none font-semibold text-muted">
                nota {fmt(first.rating)}
              </span>
            )}
          </div>
        </li>
        {rest.map((game, index) => (
          <li
            key={game.id}
            className={cn(card, "wrapped-stagger flex items-center gap-3 py-2 pr-3.5 pl-2")}
            style={stagger(index)}
          >
            <Cover game={game} sizes="42px" className="w-[2.625rem] rounded-[calc(var(--card-radius)*0.35)]" />
            <span aria-hidden="true" className="w-[1.875rem] font-display text-xl leading-none font-bold text-muted">
              #{index + 2}
            </span>
            <span className="line-clamp-2 min-w-0 flex-1 text-[15px] leading-[1.25] font-semibold break-words">
              {game.title}
            </span>
            {game.rating !== null && (
              <span className="font-label text-sm leading-none font-semibold text-text">
                <span className="sr-only">nota </span>
                {fmt(game.rating)}
              </span>
            )}
          </li>
        ))}
        {empty.map((rank, index) => (
          <li
            key={rank}
            className={cn(card, "wrapped-stagger flex items-center gap-3 py-2 pr-3.5 pl-2")}
            style={stagger(rest.length + index)}
          >
            <span
              aria-hidden="true"
              className="aspect-[3/4] w-[2.625rem] rounded-[calc(var(--card-radius)*0.35)] border border-dashed border-border-strong"
            />
            <span aria-hidden="true" className="w-[1.875rem] font-display text-xl leading-none font-bold text-muted">
              #{rank}
            </span>
            <span className="flex-1 text-[15px] font-semibold text-muted">Vaga livre</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Closing({ wrapped, profile, closing }: SlideOptions) {
  const hours = fmt(wrapped.hours);
  const summary = `Imagem da retrospectiva ${wrapped.year} de @${profile.username}: ${plural(wrapped.counts.finished, "finalizado", "finalizados")}, ${hours} horas, top 5 ${wrapped.topFive.map((game) => game.title).join(", ")}.`;
  return (
    <div className="wrapped-in flex flex-1 flex-col gap-4">
      <h2 className="font-display text-[1.75rem] leading-[1.1] font-bold">Arquivo salvo. Bora compartilhar?</h2>
      <WrappedShare
        src={`/u/${profile.username}/wrapped/${wrapped.year}/story`}
        fileName={`save-state-wrapped-${wrapped.year}.png`}
        title={`Retrospectiva ${wrapped.year}`}
        alt={summary}
        fallback={
          <div
            role="img"
            aria-label={summary}
            className="flex aspect-[9/16] w-[min(14rem,calc(45dvh*0.5625))] flex-col gap-3 self-center rounded-card border border-border bg-surface-solid p-[18px] shadow-[0_24px_60px_rgb(0_0_0/0.35)]"
          >
            <span className="flex items-center gap-1.5 font-label text-[8px] leading-none font-semibold tracking-[0.12em]">
              <SaveIcon className="size-3.5" />
              SAVE STATE
            </span>
            <span className="font-display text-[2.125rem] leading-[0.95] font-bold">
              Wrapped
              <br />
              {wrapped.year}
            </span>
            <span className="truncate font-label text-[9px] leading-none font-medium text-muted">
              @{profile.username}
            </span>
            <span className="flex items-end gap-[4%]">
              {wrapped.topFive.map((game, index) => (
                <Cover
                  key={game.id}
                  game={game}
                  sizes={index === 0 ? "52px" : "28px"}
                  className={cn("rounded-[4px]", index === 0 ? "w-[28%]" : "w-[15%]")}
                />
              ))}
            </span>
            <span className="mt-auto flex gap-3">
              <span className="flex flex-col">
                <span className="font-display text-[22px] leading-none font-bold text-accent-text">{hours}</span>
                <span className="font-label text-[8px] leading-[1.3] font-medium text-muted">HORAS</span>
              </span>
              <span className="flex flex-col">
                <span className="font-display text-[22px] leading-none font-bold">{wrapped.counts.finished}</span>
                <span className="font-label text-[8px] leading-[1.3] font-medium text-muted">FINALIZADOS</span>
              </span>
            </span>
          </div>
        }
      >
        {closing}
        <p className="text-center text-xs leading-[1.4] text-muted">O Wrapped fica disponível até 3 de janeiro.</p>
      </WrappedShare>
    </div>
  );
}

const SLIDES = [
  { id: "opening", label: "Abertura", duration: 6000, Content: Opening, show: () => true },
  { id: "stats", label: "Seu ano em números", duration: 8000, Content: Stats, show: () => true },
  { id: "timeline", label: "Mês a mês", duration: 17000, Content: Timeline, show: () => true },
  {
    id: "highlights",
    label: "Destaques",
    duration: 8000,
    Content: Highlights,
    show: (wrapped: Wrapped) => !!wrapped.longest || !!wrapped.highestRated,
  },
  {
    id: "reviews",
    label: "Reviews",
    duration: 10000,
    Content: Reviews,
    show: (wrapped: Wrapped) => wrapped.reviews.length > 0,
  },
  {
    id: "top-five",
    label: "Top 5",
    duration: 8000,
    Content: TopFive,
    show: (wrapped: Wrapped) => wrapped.topFive.length > 0,
  },
  { id: "closing", label: "Fechamento", duration: 8000, Content: Closing, show: () => true },
];

export function visibleSlides(wrapped: Wrapped) {
  return SLIDES.filter((slide) => slide.show(wrapped));
}
