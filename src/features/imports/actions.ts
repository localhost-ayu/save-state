"use server";

import { revalidatePath } from "next/cache";
import { upsertIgdbGames } from "@/features/library/catalog";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { getGamesByIds, searchGamesMany, type IgdbGame } from "@/lib/integrations/igdb/client";
import { createClient } from "@/lib/supabase/server";
import { decodeCsv, readCsv } from "./csv";
import { buildPreview, claimEntry, entryKey, playthroughFromRow, type ParsedRow, type PreviewRow } from "./lib";
import { getLibrarySnapshot } from "./queries";
import { MAX_CSV_BYTES, confirmImportSchema, type ConfirmImportInput } from "./schemas";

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

export async function confirmCsvImport(
  input: ConfirmImportInput,
): Promise<ActionResult<{ imported: number; skipped: number }>> {
  const user = await requireUser();
  const parsed = confirmImportSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const snapshot = await getLibrarySnapshot();
  const fresh = parsed.data.filter(({ row, igdbId }) => claimEntry(snapshot, row, igdbId));
  const skipped = parsed.data.length - fresh.length;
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
          created_by: user.id,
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
      items.map(({ row, gameId }) => ({
        game_id: gameId,
        status: row.status,
        platform: row.platform,
        ownership: row.ownership,
        rating: row.rating,
        is_platinum: row.isPlatinum,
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

  revalidatePath("/library");
  revalidatePath("/board");
  revalidatePath("/timeline");
  revalidatePath("/u/[username]", "page");
  return ok({ imported: created.length, skipped: skipped + items.length - created.length });
}
