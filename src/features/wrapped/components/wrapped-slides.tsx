import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { GameCover } from "@/features/library/components/game-cover";
import { PlatinumTrophy } from "@/features/library/components/platinum-trophy";
import { formatHours } from "@/features/playthroughs/lib";
import { formatPartialDate } from "@/features/timeline/lib";
import { mediaUrl } from "@/lib/media";
import type { Wrapped, WrappedGame } from "../lib";
import type { WrappedPage } from "../queries";

type Profile = WrappedPage["profile"];

export type SlideOptions = {
  wrapped: Wrapped;
  profile: Profile;
  linkGames: boolean;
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

const kicker = "font-label text-xs font-bold tracking-[0.12em] text-muted uppercase";

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function rating(value: number) {
  return `${String(value).replace(".", ",")}/10`;
}

function Cover({ game, sizes, className }: { game: WrappedGame; sizes: string; className?: string }) {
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

export function Avatar({ profile, className }: { profile: Profile; className: string }) {
  const name = profile.displayName ?? profile.username;
  return (
    <span className={`flex shrink-0 overflow-hidden rounded-full bg-surface-raised ${className}`}>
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
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <Avatar profile={profile} className="size-24 text-4xl ring-4 ring-border" />
      <h2 className="flex flex-col items-center gap-2">
        <span className={kicker}>Retrospectiva</span>
        <span className="font-display text-[5.5rem] leading-none font-bold tracking-tight">{wrapped.year}</span>
      </h2>
      <p className="flex flex-col gap-1">
        <span className="font-display text-2xl font-bold">{profile.displayName ?? profile.username}</span>
        <span className="font-label text-[13px] text-muted">@{profile.username}</span>
      </p>
      <p className="max-w-xs text-[15px] text-muted">
        {plural(wrapped.counts.played, "jogo salvo", "jogos salvos")} no memory card deste ano.
      </p>
    </div>
  );
}

function Stats({ wrapped }: SlideOptions) {
  const tiles = [
    { label: "Finalizados", value: String(wrapped.counts.finished) },
    { label: "Horas jogadas", value: wrapped.hours > 0 ? formatHours(wrapped.hours) : "—" },
    { label: "Platinas", value: String(wrapped.counts.platinums) },
    { label: "Jogos jogados", value: String(wrapped.counts.played) },
  ];
  const favorites = [
    { label: "Plataforma favorita", favorite: wrapped.topPlatform },
    { label: "Gênero favorito", favorite: wrapped.topGenre },
  ];

  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <h2 className={kicker}>{wrapped.year} em números</h2>
      <dl className="grid grid-cols-2 gap-2.5">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col-reverse gap-0.5 rounded-control bg-surface-raised p-3.5">
            <dt className="text-[13px] text-muted">{tile.label}</dt>
            <dd className="font-display text-[2rem] leading-tight font-bold">{tile.value}</dd>
          </div>
        ))}
        {favorites.map(
          ({ label, favorite }) =>
            favorite && (
              <div
                key={label}
                className="col-span-2 flex flex-col-reverse gap-0.5 rounded-control bg-surface-raised p-3.5"
              >
                <dt className="text-[13px] text-muted">
                  {label} · {plural(favorite.games, "jogo", "jogos")}
                  {favorite.hours > 0 && ` · ${formatHours(favorite.hours)}`}
                </dt>
                <dd className="truncate font-display text-2xl font-bold">{favorite.name}</dd>
              </div>
            ),
        )}
      </dl>
    </div>
  );
}

const MONTH_STEP_MS = 400;

function Timeline({ wrapped }: SlideOptions) {
  const max = Math.max(...wrapped.hoursByMonth, 1);
  const finishedIn = (month: number) =>
    wrapped.finished.filter((game) => Number(game.finishedOn?.slice(5, 7)) === month + 1);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <h2 className={kicker}>Mês a mês</h2>
      <ol className="flex flex-1 flex-col justify-between gap-1">
        {MONTHS.map((month, index) => {
          const hours = wrapped.hoursByMonth[index];
          const games = finishedIn(index);
          const summary = [
            hours > 0 ? formatHours(hours) : "sem horas registradas",
            games.length > 0 && `finalizou ${games.map((game) => game.title).join(", ")}`,
          ]
            .filter(Boolean)
            .join("; ");
          return (
            <li
              key={month}
              className="grid min-h-9 animate-[wrapped-enter_500ms_ease-out_both] grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-2 motion-reduce:animate-none"
              style={{ animationDelay: `${index * MONTH_STEP_MS}ms` }}
            >
              <span className="sr-only">
                {month}: {summary}
              </span>
              <span aria-hidden="true" className="font-label text-[11px] text-muted uppercase">
                {month.slice(0, 3)}
              </span>
              <span aria-hidden="true" className="flex min-w-0 items-center gap-2">
                <span className="h-2 flex-1 overflow-hidden rounded-pill bg-surface-raised">
                  <span
                    className="block h-full origin-left animate-[wrapped-grow_700ms_ease-out_both] rounded-pill bg-accent motion-reduce:animate-none"
                    style={{ width: `${(hours / max) * 100}%`, animationDelay: `${index * MONTH_STEP_MS}ms` }}
                  />
                </span>
                <span className="w-12 font-label text-[11px] text-muted">{hours > 0 ? formatHours(hours) : ""}</span>
              </span>
              <span aria-hidden="true" className="flex items-center gap-1">
                {games.slice(0, 3).map((game) => (
                  <Cover key={game.id} game={game} sizes="24px" className="w-6 rounded-[3px]" />
                ))}
                {games.length > 3 && <span className="font-label text-[11px] text-muted">+{games.length - 3}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Highlights({ wrapped }: SlideOptions) {
  const { longest, highestRated, firstFinished, lastFinished } = wrapped;
  const same = longest && highestRated && longest.id === highestRated.id;
  const items = [
    longest && {
      label: same ? "Mais tempo e maior nota" : "Mais tempo jogado",
      game: longest,
      detail: [formatHours(longest.hours), same && longest.rating !== null && rating(longest.rating)]
        .filter(Boolean)
        .join(" · "),
    },
    !same &&
      highestRated &&
      highestRated.rating !== null && { label: "Maior nota", game: highestRated, detail: rating(highestRated.rating) },
  ].filter((item) => !!item);

  return (
    <div className="flex flex-1 flex-col justify-center gap-4">
      <h2 className={kicker}>Destaques</h2>
      <ul className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <li key={item.label} className={`flex flex-col gap-2 ${items.length === 1 ? "col-span-2 items-center" : ""}`}>
            <Cover
              game={item.game}
              sizes="(min-width: 640px) 220px, 45vw"
              className={`rounded-control ${items.length === 1 ? "w-48" : "w-full"}`}
            />
            <span className="text-[13px] text-muted">{item.label}</span>
            <span className="flex items-center gap-1.5 font-display text-lg leading-tight font-bold">
              {item.game.title}
              {item.game.isPlatinum && <PlatinumTrophy className="size-4 shrink-0 text-platinum" />}
            </span>
            <span className="font-label text-sm font-bold">{item.detail}</span>
          </li>
        ))}
      </ul>
      {firstFinished && lastFinished && firstFinished.id !== lastFinished.id && (
        <p className="text-sm text-muted">
          Abriu o ano finalizando <strong className="text-text">{firstFinished.title}</strong> e fechou com{" "}
          <strong className="text-text">{lastFinished.title}</strong>.
        </p>
      )}
    </div>
  );
}

function Reviews({ wrapped, linkGames }: SlideOptions) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <h2 className={kicker}>{plural(wrapped.reviews.length, "review", "reviews")} no ano</h2>
      <ul className="flex flex-col gap-3">
        {wrapped.reviews.map((review) => (
          <li key={review.game.id} className="flex gap-3 rounded-control bg-surface-raised p-3">
            <Cover game={review.game} sizes="48px" className="w-12 self-start rounded-[4px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex items-center gap-2 font-semibold">
                {linkGames ? (
                  <Link href={`/games/${review.game.id}` as Route} className="underline-offset-2 hover:underline">
                    {review.game.title}
                  </Link>
                ) : (
                  review.game.title
                )}
                {review.isPrivate && <span className="font-label text-[10px] text-muted uppercase">Privada</span>}
              </span>
              <p className="line-clamp-4 text-sm leading-relaxed whitespace-pre-line">“{review.body}”</p>
              <time className="font-label text-[11px] text-muted" dateTime={review.createdAt}>
                {formatPartialDate({ date: review.createdAt.slice(0, 10), precision: "day" }).toUpperCase()}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopFive({ wrapped, topFiveAction }: SlideOptions) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <h2 className={kicker}>Top 5 de {wrapped.year}</h2>
      <ol className="flex flex-col gap-2">
        {wrapped.topFive.map((game, index) => (
          <li key={game.id} className="flex items-center gap-3">
            <span className="w-7 font-display text-2xl font-bold">{index + 1}</span>
            <Cover game={game} sizes="56px" className="w-14 rounded-[4px]" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-1.5 truncate font-semibold">
                {game.title}
                {game.isPlatinum && <PlatinumTrophy className="size-3.5 shrink-0 text-platinum" />}
              </span>
              <span className="font-label text-[11px] text-muted">
                {[game.platform, game.hours > 0 && formatHours(game.hours)].filter(Boolean).join(" · ")}
              </span>
            </span>
            {game.rating !== null && <span className="font-label text-sm font-bold">{rating(game.rating)}</span>}
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        {wrapped.topFiveCustomized ? "Escolhido a dedo." : "Pela nota e pelas horas jogadas."}
      </p>
      {topFiveAction}
    </div>
  );
}

function Closing({ wrapped, profile, closing }: SlideOptions) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <h2 className="font-display text-3xl font-bold">Jogo salvo, {wrapped.year}.</h2>
      <div
        data-share-slot=""
        className="flex flex-col gap-3 rounded-control border border-dashed border-border-strong p-4"
      >
        <div className="flex gap-1.5">
          {wrapped.topFive.map((game) => (
            <Cover key={game.id} game={game} sizes="64px" className="w-1/5 rounded-[4px]" />
          ))}
        </div>
        <p className="font-label text-sm">
          {plural(wrapped.counts.finished, "finalizado", "finalizados")}
          {wrapped.hours > 0 && ` · ${formatHours(wrapped.hours)}`}
        </p>
        <p className="font-label text-[11px] text-muted">@{profile.username} · Save State</p>
      </div>
      {closing}
    </div>
  );
}

const SLIDES = [
  { id: "opening", label: "Abertura", duration: 5000, Content: Opening, show: () => true },
  { id: "stats", label: "Números do ano", duration: 7000, Content: Stats, show: () => true },
  { id: "timeline", label: "Mês a mês", duration: 10000, Content: Timeline, show: () => true },
  {
    id: "highlights",
    label: "Destaques",
    duration: 7000,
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
