"use server";

import { revalidatePath } from "next/cache";
import { upsertIgdbGames } from "@/features/library/catalog";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { getGamesByIds, getIgdbIdsBySteamAppIds, searchGamesMany, type IgdbGame } from "@/lib/integrations/igdb/client";
import { getOwnedGames, isSteamAvailable, resolveVanityUrl, type SteamGame } from "@/lib/integrations/steam/client";
import { createClient } from "@/lib/supabase/server";
import { decodeCsv, readCsv } from "./csv";
import { buildPreview, claimEntry, entryKey, playthroughFromRow, type ParsedRow, type PreviewRow } from "./lib";
import { getLibrarySnapshot, getSteamEntries, getSteamId } from "./queries";
import {
  MAX_CSV_BYTES,
  confirmImportSchema,
  confirmSteamImportSchema,
  steamProfileSchema,
  type ConfirmImportInput,
  type ConfirmSteamImportInput,
  type ImportRow,
  type SteamProfileInput,
} from "./schemas";
import { STEAM_PLATFORM, buildSteamPreview, parseSteamProfile, planSteamSync, type SteamPreviewRow } from "./steam";

const DELETE_CHUNK = 100;

export type CsvPreview = { rows: PreviewRow[]; igdbAvailable: boolean };

export async function previewCsvImport(formData: FormData): Promise<ActionResult<CsvPreview>> {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Escolha um arquivo CSV");
  if (file.size > MAX_CSV_BYTES) return fail("O arquivo passa de 1 MB");

  let parsed: ParsedRow[];
  try {
    parsed = readCsv(decodeCsv(await file.arrayBuffer()));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Arquivo inválido");
  }

  const snapshot = await getLibrarySnapshot();
  const byId = await getGamesByIds([...new Set(parsed.flatMap(({ igdbId }) => (igdbId ? [igdbId] : [])))])
    .then((games) => new Map(games.map((game) => [game.igdbId, game])))
    .catch(() => new Map<number, IgdbGame>());
  const toSearch = parsed.flatMap(({ rowNumber, row, igdbId }) =>
    row && !(igdbId && byId.has(igdbId)) && !snapshot.keys.has(entryKey(row.title, row.platform))
      ? [{ rowNumber, title: row.title }]
      : [],
  );
  const results = await searchGamesMany(toSearch.map(({ title }) => title))
    .then((found) => new Map(toSearch.map(({ rowNumber }, index) => [rowNumber, found[index]])))
    .catch(() => null);

  return ok({ rows: buildPreview(parsed, snapshot, results, byId), igdbAvailable: results !== null });
}

type ImportResult = { imported: number; skipped: number };

type ImportItem = { row: ImportRow; igdbId: number | null; steamAppId?: number; steamMinutes?: number };

export async function confirmCsvImport(input: ConfirmImportInput): Promise<ActionResult<ImportResult>> {
  const user = await requireUser();
  const parsed = confirmImportSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return importItems(user.id, parsed.data);
}

async function importItems(userId: string, input: ImportItem[]): Promise<ActionResult<ImportResult>> {
  const snapshot = await getLibrarySnapshot();
  const fresh = input.filter(({ row, igdbId, steamAppId }) => claimEntry(snapshot, row, igdbId, steamAppId ?? null));
  const skipped = input.length - fresh.length;
  if (fresh.length === 0) return ok({ imported: 0, skipped });

  let igdbGameIds: Map<number, string>;
  try {
    const igdbIds = fresh.flatMap(({ igdbId }) => (igdbId === null ? [] : [igdbId]));
    igdbGameIds = igdbIds.length > 0 ? await upsertIgdbGames(await getGamesByIds(igdbIds)) : new Map();
  } catch {
    return fail("IGDB indisponível. Tente de novo ou importe sem vincular ao IGDB.");
  }

  const supabase = await createClient();
  const manual = fresh.filter(({ igdbId }) => igdbId === null || !igdbGameIds.has(igdbId));
  const manualGameIds = new Map<string, string>();
  if (manual.length > 0) {
    const { data, error } = await supabase
      .from("games")
      .insert(
        manual.map(({ row }) => ({
          source: "manual" as const,
          title: row.title,
          platforms: row.platform ? [row.platform] : [],
          created_by: userId,
        })),
      )
      .select("id, title, platforms");
    if (error) return fail(error.message);
    for (const game of data) manualGameIds.set(entryKey(game.title, game.platforms[0] ?? null), game.id);
  }

  const items = fresh.map((item) => ({
    ...item,
    gameId:
      (item.igdbId !== null && igdbGameIds.get(item.igdbId)) ||
      manualGameIds.get(entryKey(item.row.title, item.row.platform))!,
  }));

  const { data: entries, error: entriesError } = await supabase
    .from("library_entries")
    .upsert(
      items.map(({ row, gameId, steamAppId, steamMinutes }) => ({
        game_id: gameId,
        status: row.status,
        platform: row.platform,
        ownership: row.ownership,
        rating: row.rating,
        is_platinum: row.isPlatinum,
        steam_appid: steamAppId ?? null,
        steam_minutes: steamMinutes ?? null,
      })),
      { onConflict: "user_id,game_id", ignoreDuplicates: true },
    )
    .select("id, game_id");
  if (entriesError) return fail(entriesError.message);

  const entryIds = new Map(entries.map((entry) => [entry.game_id, entry.id]));
  const created = items.flatMap((item) => {
    const entryId = entryIds.get(item.gameId);
    return entryId ? [{ ...item.row, entryId }] : [];
  });

  const playthroughs = created.flatMap((row) => {
    const playthrough = playthroughFromRow(row);
    return playthrough ? [{ ...playthrough, library_entry_id: row.entryId }] : [];
  });
  const reviews = created.flatMap((row) =>
    row.review ? [{ library_entry_id: row.entryId, body: row.review, is_private: true }] : [],
  );
  const detailsError =
    (playthroughs.length > 0 ? (await supabase.from("playthroughs").insert(playthroughs)).error : null) ??
    (reviews.length > 0 ? (await supabase.from("reviews").insert(reviews)).error : null);
  if (detailsError) {
    const ids = entries.map((entry) => entry.id);
    for (let start = 0; start < ids.length; start += DELETE_CHUNK) {
      await supabase
        .from("library_entries")
        .delete()
        .in("id", ids.slice(start, start + DELETE_CHUNK));
    }
    return fail(detailsError.message);
  }

  revalidateLibrary();
  return ok({ imported: created.length, skipped: skipped + items.length - created.length });
}

function revalidateLibrary() {
  revalidatePath("/library");
  revalidatePath("/board");
  revalidatePath("/timeline");
  revalidatePath("/u/[username]", "page");
}

const STEAM_UNAVAILABLE = "Importação da Steam indisponível: STEAM_WEB_API_KEY não configurada.";
const STEAM_FAILED = "Steam indisponível. Tente de novo em instantes.";

export type SteamPreview =
  { kind: "empty" } | { kind: "ready"; rows: SteamPreviewRow[]; updated: number; igdbAvailable: boolean };

export async function previewSteamImport(input: SteamProfileInput): Promise<ActionResult<SteamPreview>> {
  const user = await requireUser();
  if (!isSteamAvailable()) return fail(STEAM_UNAVAILABLE);
  const parsed = steamProfileSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const profile = parseSteamProfile(parsed.data.profile);
  if (!profile) return fail("Use o link do perfil, o nome personalizado ou o SteamID64");

  let steamId: string | null;
  let games: SteamGame[];
  try {
    steamId = "steamId" in profile ? profile.steamId : await resolveVanityUrl(profile.vanity);
    if (!steamId) return fail("Perfil da Steam não encontrado");
    games = await getOwnedGames(steamId);
  } catch {
    return fail(STEAM_FAILED);
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("steam_accounts")
    .upsert({ user_id: user.id, steam_id: steamId }, { onConflict: "user_id" });
  if (error) return fail(error.message);
  if (games.length === 0) return ok({ kind: "empty" });

  const igdbIds = await getIgdbIdsBySteamAppIds(games.map(({ appid }) => appid)).catch(() => null);
  return ok(await steamPreview(games, igdbIds, 0));
}

export async function confirmSteamImport(input: ConfirmSteamImportInput): Promise<ActionResult<ImportResult>> {
  const user = await requireUser();
  if (!isSteamAvailable()) return fail(STEAM_UNAVAILABLE);
  const parsed = confirmSteamImportSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return importItems(
    user.id,
    parsed.data.map(({ row, igdbId, appid, minutes }) => ({ row, igdbId, steamAppId: appid, steamMinutes: minutes })),
  );
}

export async function syncSteam(): Promise<ActionResult<SteamPreview>> {
  await requireUser();
  if (!isSteamAvailable()) return fail(STEAM_UNAVAILABLE);
  const steamId = await getSteamId();
  if (!steamId) return fail("Importe sua biblioteca da Steam antes de sincronizar");

  let games: SteamGame[];
  try {
    games = await getOwnedGames(steamId);
  } catch {
    return fail(STEAM_FAILED);
  }
  if (games.length === 0) return ok({ kind: "empty" });

  const entries = await getSteamEntries();
  const linked = new Set(entries.map(({ steamAppId }) => steamAppId));
  const unlinked = games.flatMap(({ appid }) => (linked.has(appid) ? [] : [appid]));
  const igdbIds = await getIgdbIdsBySteamAppIds(unlinked).catch(() => null);
  const { updates, fresh } = planSteamSync(games, entries, igdbIds ?? new Map());

  if (updates.length > 0) {
    const supabase = await createClient();
    const { error } = await supabase.from("library_entries").upsert(updates, { onConflict: "id" });
    if (error) return fail(error.message);
    revalidateLibrary();
  }

  const preview = await steamPreview(fresh, igdbIds, updates.length);
  return ok(
    preview.kind === "ready" ? { ...preview, rows: preview.rows.filter(({ duplicate }) => !duplicate) } : preview,
  );
}

async function steamPreview(
  games: SteamGame[],
  igdbIds: Map<number, number> | null,
  updated: number,
): Promise<SteamPreview> {
  const snapshot = await getLibrarySnapshot();
  let byAppId = new Map<number, IgdbGame>();
  let search: Map<number, IgdbGame[]> | null = null;

  if (igdbIds) {
    try {
      const linkedIds = [...new Set(games.flatMap(({ appid }) => igdbIds.get(appid) ?? []))];
      const igdbGames = new Map((await getGamesByIds(linkedIds)).map((game) => [game.igdbId, game]));
      byAppId = new Map(
        games.flatMap(({ appid }) => {
          const game = igdbGames.get(igdbIds.get(appid) ?? 0);
          return game ? [[appid, game] as const] : [];
        }),
      );
      const toSearch = games.filter(
        ({ appid, name }) =>
          !byAppId.has(appid) && !snapshot.steamAppIds.has(appid) && !snapshot.keys.has(entryKey(name, STEAM_PLATFORM)),
      );
      const found = await searchGamesMany(toSearch.map(({ name }) => name));
      search = new Map(toSearch.map(({ appid }, index) => [appid, found[index]]));
    } catch {}
  }

  return {
    kind: "ready",
    rows: buildSteamPreview(games, snapshot, byAppId, search),
    updated,
    igdbAvailable: search !== null,
  };
}
