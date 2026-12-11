import { hoursInYear, playthroughYear } from "@/features/playthroughs/lib";
import { segmentForYear } from "@/features/timeline/lib";
import { todayIso } from "@/lib/dates";
import type { CoverPreference, DatePrecision, GameStatus } from "@/types/database";

type PreviewEnv = { WRAPPED_PREVIEW?: string; NODE_ENV?: string };

export function wrappedYear(now = new Date()): number | null {
  const [year, month, day] = todayIso(now).split("-").map(Number);
  if (month === 12) return year;
  if (month === 1 && day <= 3) return year - 1;
  return null;
}

export function isWrappedOpen(now = new Date()) {
  return wrappedYear(now) !== null;
}

export function isWrappedPreview(env: PreviewEnv = process.env) {
  return env.WRAPPED_PREVIEW === "1" && env.NODE_ENV !== "production";
}

export function isWrappedYearAvailable(year: number, now = new Date(), preview = isWrappedPreview()) {
  if (preview) return year <= Number(todayIso(now).slice(0, 4));
  return year === wrappedYear(now);
}

export function availableWrappedYear(now = new Date(), preview = isWrappedPreview()) {
  return wrappedYear(now) ?? (preview ? Number(todayIso(now).slice(0, 4)) : null);
}

export type WrappedPlaythrough = {
  started_on: string | null;
  started_precision: DatePrecision;
  finished_on: string | null;
  finished_precision: DatePrecision;
  outcome: GameStatus | null;
  hours: number | null;
};

export type WrappedEntryRow = {
  id: string;
  status: GameStatus;
  status_changed_at: string;
  platform: string | null;
  rating: number | null;
  is_platinum: boolean;
  custom_cover_path: string | null;
  game: { title: string; cover_url: string | null; genres: string[] };
  playthroughs: WrappedPlaythrough[];
  review: { body: string; is_private: boolean; created_at: string } | null;
};

export type WrappedVisibility = "private" | "public";

export type WrappedInput = {
  year: number;
  entries: WrappedEntryRow[];
  picks: string[] | null;
  cover: CoverPreference;
  visibility: WrappedVisibility;
  today: string;
};

export type WrappedGame = {
  id: string;
  title: string;
  coverUrl: string | null;
  customCoverPath: string | null;
  platform: string | null;
  rating: number | null;
  isPlatinum: boolean;
  hours: number;
  finishedOn: string | null;
  startedOn: string | null;
};

export type WrappedFavorite = { name: string; games: number; hours: number };

export type WrappedReview = { game: WrappedGame; body: string; isPrivate: boolean; createdAt: string };

export type Wrapped = {
  year: number;
  isEmpty: boolean;
  counts: { played: number; started: number; finished: number; dropped: number; platinums: number };
  hours: number;
  hoursByMonth: number[];
  topPlatform: WrappedFavorite | null;
  topGenre: WrappedFavorite | null;
  longest: WrappedGame | null;
  highestRated: WrappedGame | null;
  firstFinished: WrappedGame | null;
  lastFinished: WrappedGame | null;
  played: WrappedGame[];
  finished: WrappedGame[];
  reviews: WrappedReview[];
  topFive: WrappedGame[];
  topFiveCustomized: boolean;
  cover: CoverPreference;
};

const TOP_SIZE = 5;

function finishedInYear(entry: WrappedEntryRow, year: string) {
  const completedOn = entry.playthroughs
    .filter((playthrough) => playthrough.outcome === "completed" && playthrough.finished_on)
    .map((playthrough) => playthrough.finished_on as string)
    .sort();
  const inYear = completedOn.filter((date) => date.startsWith(year));
  if (inYear.length > 0) return inYear[inYear.length - 1];
  if (entry.status !== "completed" || completedOn.length > 0) return null;
  const fallback = todayIso(new Date(entry.status_changed_at));
  return fallback.startsWith(year) ? fallback : null;
}

function startedInYear(entry: WrappedEntryRow, year: string) {
  return (
    entry.playthroughs
      .filter((playthrough) => playthrough.started_precision !== "year" && playthrough.started_on?.startsWith(year))
      .map((playthrough) => playthrough.started_on as string)
      .sort()[0] ?? null
  );
}

function playedInYear(entry: WrappedEntryRow, year: number, today: Date) {
  return entry.playthroughs.some((playthrough) => segmentFor(playthrough, year, today));
}

function segmentFor(playthrough: WrappedPlaythrough, year: number, today: Date) {
  return segmentForYear(
    {
      start: { date: playthrough.started_on, precision: playthrough.started_precision },
      end: { date: playthrough.finished_on, precision: playthrough.finished_precision },
    },
    year,
    today,
  );
}

function hoursByMonth(playthroughs: WrappedPlaythrough[], year: number, today: Date) {
  const months = Array.from({ length: 12 }, () => 0);
  const monthStarts = Array.from(
    { length: 13 },
    (_, month) => (Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / 86_400_000,
  );

  for (const playthrough of playthroughs) {
    if (playthroughYear(playthrough) !== String(year) || !playthrough.hours) continue;
    const segment = segmentFor(playthrough, year, today);
    if (!segment) continue;
    const start = segment.startDay;
    const end = Math.max(segment.endDay, start) + 1;
    for (let month = 0; month < 12; month++) {
      const overlap = Math.min(end, monthStarts[month + 1]) - Math.max(start, monthStarts[month]);
      if (overlap > 0) months[month] += (playthrough.hours * overlap) / (end - start);
    }
  }
  return months;
}

function favorite(games: { names: string[]; hours: number }[]): WrappedFavorite | null {
  const tally = new Map<string, WrappedFavorite>();
  for (const game of games) {
    for (const name of new Set(game.names)) {
      const current = tally.get(name) ?? { name, games: 0, hours: 0 };
      tally.set(name, { name, games: current.games + 1, hours: current.hours + game.hours });
    }
  }
  return (
    [...tally.values()].sort((a, b) => b.games - a.games || b.hours - a.hours || a.name.localeCompare(b.name))[0] ??
    null
  );
}

function byRatingThenHours(a: WrappedGame, b: WrappedGame) {
  return (b.rating ?? -1) - (a.rating ?? -1) || b.hours - a.hours || a.title.localeCompare(b.title);
}

export function topFive(games: WrappedGame[], picks: string[] | null) {
  const byId = new Map(games.map((game) => [game.id, game]));
  const picked = [...new Set(picks ?? [])].flatMap((id) => byId.get(id) ?? []).slice(0, TOP_SIZE);
  const pickedIds = new Set(picked.map((game) => game.id));
  const rest = games.filter((game) => !pickedIds.has(game.id)).sort(byRatingThenHours);
  return { games: [...picked, ...rest].slice(0, TOP_SIZE), customized: picked.length > 0 };
}

export function aggregateWrapped({ year, entries, picks, cover, visibility, today }: WrappedInput): Wrapped {
  const yearKey = String(year);
  const todayDate = new Date(`${today}T00:00:00Z`);

  const toGame = (entry: WrappedEntryRow): WrappedGame => ({
    id: entry.id,
    title: entry.game.title,
    coverUrl: entry.game.cover_url,
    customCoverPath: cover === "custom" ? entry.custom_cover_path : null,
    platform: entry.platform,
    rating: entry.rating,
    isPlatinum: entry.is_platinum,
    hours: hoursInYear(entry.playthroughs, yearKey),
    finishedOn: finishedInYear(entry, yearKey),
    startedOn: startedInYear(entry, yearKey),
  });

  const playedEntries = entries.filter(
    (entry) => playedInYear(entry, year, todayDate) || finishedInYear(entry, yearKey),
  );
  const played = playedEntries.map(toGame);
  const finished = played
    .filter((game) => game.finishedOn)
    .sort((a, b) => (a.finishedOn as string).localeCompare(b.finishedOn as string));
  const started = entries.filter((entry) =>
    entry.playthroughs.some((playthrough) => playthrough.started_on?.startsWith(yearKey)),
  );
  const dropped = entries.filter((entry) =>
    entry.playthroughs.some(
      (playthrough) => playthrough.outcome === "dropped" && playthrough.finished_on?.startsWith(yearKey),
    ),
  );
  const allPlaythroughs = entries.flatMap((entry) => entry.playthroughs);
  const longest = played.filter((game) => game.hours > 0).sort((a, b) => b.hours - a.hours)[0] ?? null;
  const highestRated = played.filter((game) => game.rating !== null).sort(byRatingThenHours)[0] ?? null;
  const top = topFive(played, picks);
  const gamesById = new Map(played.map((game) => [game.id, game]));

  const reviews = entries
    .flatMap((entry) => {
      const review = entry.review;
      if (!review || (visibility === "public" && review.is_private)) return [];
      if (todayIso(new Date(review.created_at)).slice(0, 4) !== yearKey) return [];
      return [
        {
          game: gamesById.get(entry.id) ?? toGame(entry),
          body: review.body,
          isPrivate: review.is_private,
          createdAt: review.created_at,
        },
      ];
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    year,
    isEmpty: played.length === 0,
    counts: {
      played: played.length,
      started: started.length,
      finished: finished.length,
      dropped: dropped.length,
      platinums: finished.filter((game) => game.isPlatinum).length,
    },
    hours: hoursInYear(allPlaythroughs, yearKey),
    hoursByMonth: hoursByMonth(allPlaythroughs, year, todayDate),
    topPlatform: favorite(played.map((game) => ({ names: game.platform ? [game.platform] : [], hours: game.hours }))),
    topGenre: favorite(playedEntries.map((entry, index) => ({ names: entry.game.genres, hours: played[index].hours }))),
    longest,
    highestRated,
    firstFinished: finished[0] ?? null,
    lastFinished: finished[finished.length - 1] ?? null,
    played: visibility === "public" ? [] : played,
    finished,
    reviews,
    topFive: top.games,
    topFiveCustomized: top.customized,
    cover,
  };
}
