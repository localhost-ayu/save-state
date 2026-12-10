import type { IgdbGame } from "@/lib/integrations/igdb/client";
import type { SteamGame } from "@/lib/integrations/steam/client";
import type { GameStatus } from "@/types/database";
import { claimEntry, classifyMatch, toCandidate, type LibrarySnapshot, type Match, type PreviewRow } from "./lib";
import type { ImportRow } from "./schemas";

export const STEAM_PLATFORM = "PC";

const STEAM_ID64 = /^7656119\d{10}$/;
const VANITY = /^[\w-]{2,32}$/;

export type SteamProfile = { steamId: string } | { vanity: string };

export type SteamPreviewRow = PreviewRow & { appid: number; minutes: number };

export type SteamEntry = {
  id: string;
  gameId: string;
  igdbId: number | null;
  steamAppId: number | null;
  steamMinutes: number | null;
};

export type SteamUpdate = { id: string; game_id: string; steam_appid: number; steam_minutes: number };

export function parseSteamProfile(input: string): SteamProfile | null {
  const value = input.trim();
  const url = value.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([^/?#\s]+)\/?(?:[?#].*)?$/i);
  const [kind, id] = url ? [url[1].toLowerCase(), url[2]] : [null, value];

  if (kind !== "id" && STEAM_ID64.test(id)) return { steamId: id };
  if (kind !== "profiles" && VANITY.test(id)) return { vanity: id };
  return null;
}

export function steamStatus(game: Pick<SteamGame, "minutes" | "recentMinutes">): GameStatus {
  if (game.recentMinutes > 0) return "playing";
  return game.minutes > 0 ? "paused" : "backlog";
}

export function steamRow(game: SteamGame): ImportRow {
  return {
    title: game.name.trim().slice(0, 300),
    platform: STEAM_PLATFORM,
    status: steamStatus(game),
    rating: null,
    isPlatinum: false,
    ownership: ["digital"],
    startedOn: null,
    startedPrecision: "day",
    finishedOn: null,
    finishedPrecision: "day",
    hours: null,
    review: null,
  };
}

export function buildSteamPreview(
  games: SteamGame[],
  snapshot: LibrarySnapshot,
  byAppId: Map<number, IgdbGame>,
  searchResults: Map<number, IgdbGame[]> | null,
): SteamPreviewRow[] {
  return games.map((game, index) => {
    const row = steamRow(game);
    const linked = byAppId.get(game.appid);
    const match: Match = linked
      ? { kind: "matched", game: toCandidate(linked) }
      : classifyMatch(row.title, row.platform, searchResults?.get(game.appid) ?? []);
    const igdbId = match.kind === "matched" ? match.game.igdbId : null;
    return {
      rowNumber: index + 1,
      row,
      errors: [],
      match,
      duplicate: !claimEntry(snapshot, row, igdbId, game.appid),
      appid: game.appid,
      minutes: game.minutes,
    };
  });
}

export function planSteamSync(games: SteamGame[], entries: SteamEntry[], igdbIds: Map<number, number>) {
  const byAppId = new Map(entries.flatMap((entry) => (entry.steamAppId === null ? [] : [[entry.steamAppId, entry]])));
  const byIgdbId = new Map(
    entries.flatMap((entry) => (entry.steamAppId === null && entry.igdbId !== null ? [[entry.igdbId, entry]] : [])),
  );
  const updates: SteamUpdate[] = [];
  const fresh: SteamGame[] = [];

  for (const game of games) {
    const igdbId = igdbIds.get(game.appid);
    const linked = igdbId === undefined ? undefined : byIgdbId.get(igdbId);
    const entry = byAppId.get(game.appid) ?? linked;
    if (!entry) {
      fresh.push(game);
      continue;
    }
    if (entry === linked) byIgdbId.delete(igdbId!);
    if (entry.steamAppId !== game.appid || entry.steamMinutes !== game.minutes) {
      updates.push({ id: entry.id, game_id: entry.gameId, steam_appid: game.appid, steam_minutes: game.minutes });
    }
  }
  return { updates, fresh };
}
