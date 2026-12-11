import type { IgdbGame } from "@/lib/integrations/igdb/client";
import type { ImportRow } from "./schemas";

export type MatchCandidate = Pick<IgdbGame, "igdbId" | "title" | "coverUrl" | "releaseDate" | "platforms">;

export type Match =
  { kind: "matched"; game: MatchCandidate } | { kind: "ambiguous"; candidates: MatchCandidate[] } | { kind: "none" };

export type ParsedRow = { rowNumber: number; row: ImportRow | null; errors: string[]; igdbId?: number };

export type PreviewRow = ParsedRow & { match: Match; duplicate: boolean };

export type LibrarySnapshot = { igdbIds: Set<number>; keys: Set<string>; steamAppIds: Set<number> };

const MAX_CANDIDATES = 5;

export function matchKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function entryKey(title: string, platform: string | null) {
  return `${matchKey(title)}|${matchKey(platform ?? "")}`;
}

export function claimEntry(
  snapshot: LibrarySnapshot,
  row: Pick<ImportRow, "title" | "platform">,
  igdbId: number | null,
  steamAppId: number | null = null,
) {
  const key = entryKey(row.title, row.platform);
  if (
    snapshot.keys.has(key) ||
    (igdbId !== null && snapshot.igdbIds.has(igdbId)) ||
    (steamAppId !== null && snapshot.steamAppIds.has(steamAppId))
  ) {
    return false;
  }
  snapshot.keys.add(key);
  if (igdbId !== null) snapshot.igdbIds.add(igdbId);
  if (steamAppId !== null) snapshot.steamAppIds.add(steamAppId);
  return true;
}

export function toCandidate({ igdbId, title, coverUrl, releaseDate, platforms }: IgdbGame): MatchCandidate {
  return { igdbId, title, coverUrl, releaseDate, platforms };
}

export function classifyMatch(title: string, platform: string | null, results: IgdbGame[]): Match {
  if (results.length === 0) return { kind: "none" };

  const exact = results.filter((game) => matchKey(game.title) === matchKey(title));
  const onPlatform = platform
    ? exact.filter((game) => game.platforms.some((name) => matchKey(name) === matchKey(platform)))
    : [];
  const clear = onPlatform.length === 1 ? onPlatform : exact;
  if (clear.length === 1) return { kind: "matched", game: toCandidate(clear[0]) };

  const candidates = exact.length > 0 ? exact : results;
  return { kind: "ambiguous", candidates: candidates.slice(0, MAX_CANDIDATES).map(toCandidate) };
}

export function buildPreview(
  rows: ParsedRow[],
  snapshot: LibrarySnapshot,
  results: Map<number, IgdbGame[]> | null,
  byId: Map<number, IgdbGame> = new Map(),
): PreviewRow[] {
  return rows.map((parsed) => {
    if (!parsed.row) return { ...parsed, match: { kind: "none" }, duplicate: false };

    const exact = parsed.igdbId === undefined ? undefined : byId.get(parsed.igdbId);
    const match: Match = exact
      ? { kind: "matched", game: toCandidate(exact) }
      : classifyMatch(parsed.row.title, parsed.row.platform, results?.get(parsed.rowNumber) ?? []);
    const igdbId = match.kind === "matched" ? match.game.igdbId : null;
    return { ...parsed, match, duplicate: !claimEntry(snapshot, parsed.row, igdbId) };
  });
}

export function playthroughFromRow(row: ImportRow) {
  if (!row.startedOn && !row.finishedOn && row.hours === null) return null;
  const ended = row.status === "completed" || row.status === "dropped";
  if (ended && !row.finishedOn && row.hours === null) return null;
  const closed = ended && row.finishedOn;
  return {
    started_on: row.startedOn,
    started_precision: row.startedPrecision,
    finished_on: row.finishedOn,
    finished_precision: row.finishedPrecision,
    outcome: closed ? row.status : null,
    hours: row.hours,
  };
}
