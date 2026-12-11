"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import {
  getCompletionProgress,
  getUserProfile,
  isRetroAvailable,
  type RawRetroGame,
  type RetroProfile,
} from "@/lib/integrations/retroachievements/client";
import { createClient } from "@/lib/supabase/server";
import { suggestMatches, toProgressRow, type MatchSuggestion, type RetroProgressRow } from "./lib";
import { PROGRESS_FIELDS, getMatchableEntries, getRetroAccount } from "./queries";
import {
  confirmRetroMatchesSchema,
  retroAccountSchema,
  type ConfirmRetroMatchesInput,
  type RetroAccountInput,
} from "./schemas";

const RETRO_UNAVAILABLE = "RetroAchievements indisponível: RA_API_KEY não configurada.";
const RETRO_FAILED = "RetroAchievements indisponível. Tente de novo em instantes.";
const UNIQUE_VIOLATION = "23505";

export type RetroSyncResult = { synced: number };

export type RetroPreview = RetroSyncResult & {
  linked: number;
  rows: { game: RetroProgressRow; suggestions: MatchSuggestion[] }[];
};

function revalidateRetro() {
  revalidatePath("/settings");
  revalidatePath("/games/[id]", "page");
  revalidatePath("/u/[username]", "page");
}

export async function saveRetroAccount(input: RetroAccountInput): Promise<ActionResult<{ username: string }>> {
  const user = await requireUser();
  if (!isRetroAvailable()) return fail(RETRO_UNAVAILABLE);
  const parsed = retroAccountSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  let profile: RetroProfile | null;
  try {
    profile = await getUserProfile(parsed.data.username);
  } catch {
    return fail(RETRO_FAILED);
  }
  if (!profile) return fail("Usuário do RetroAchievements não encontrado");

  const supabase = await createClient();
  const { error } = await supabase
    .from("retro_accounts")
    .upsert({ user_id: user.id, username: profile.username, ulid: profile.ulid }, { onConflict: "user_id" });
  if (error) return fail(error.message);

  revalidatePath("/settings");
  return ok({ username: profile.username });
}

async function pullProgress(userId: string): Promise<ActionResult<RetroProgressRow[]>> {
  const account = await getRetroAccount();
  if (!account) return fail("Informe seu usuário do RetroAchievements antes de sincronizar");

  let games: RawRetroGame[];
  try {
    games = await getCompletionProgress(account.ulid);
  } catch {
    return fail(RETRO_FAILED);
  }
  if (games.length === 0) return ok([]);

  const syncedAt = new Date().toISOString();
  const rows = games.map((game) => toProgressRow(game, syncedAt));
  const supabase = await createClient();
  const { error } = await supabase.from("retro_progress").upsert(
    rows.map((row) => ({ ...row, user_id: userId })),
    { onConflict: "user_id,ra_game_id" },
  );
  if (error) return fail(error.message);

  revalidateRetro();
  return ok(rows);
}

export async function syncRetro(): Promise<ActionResult<RetroSyncResult>> {
  const user = await requireUser();
  if (!isRetroAvailable()) return fail(RETRO_UNAVAILABLE);
  const pulled = await pullProgress(user.id);
  return pulled.ok ? ok({ synced: pulled.data.length }) : pulled;
}

export async function previewRetroSync(): Promise<ActionResult<RetroPreview>> {
  const user = await requireUser();
  if (!isRetroAvailable()) return fail(RETRO_UNAVAILABLE);
  const pulled = await pullProgress(user.id);
  if (!pulled.ok) return pulled;

  const { entries, linkedGameIds } = await getMatchableEntries();
  const unlinked = pulled.data.filter(({ ra_game_id }) => !linkedGameIds.has(ra_game_id));
  return ok({
    synced: pulled.data.length,
    linked: pulled.data.length - unlinked.length,
    rows: suggestMatches(unlinked, entries),
  });
}

export async function confirmRetroMatches(input: ConfirmRetroMatchesInput): Promise<ActionResult<{ linked: number }>> {
  const user = await requireUser();
  if (!isRetroAvailable()) return fail(RETRO_UNAVAILABLE);
  const parsed = confirmRetroMatchesSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data: rows, error: rowsError } = await supabase
    .from("retro_progress")
    .select(PROGRESS_FIELDS)
    .eq("user_id", user.id)
    .in(
      "ra_game_id",
      parsed.data.map(({ raGameId }) => raGameId),
    );
  if (rowsError) return fail(rowsError.message);
  if (rows.length === 0) return fail("Sincronize o RetroAchievements antes de confirmar");

  const entryIds = new Map(parsed.data.map(({ raGameId, entryId }) => [raGameId, entryId]));
  const { error } = await supabase.from("retro_progress").upsert(
    rows.map((row) => ({ ...row, user_id: user.id, library_entry_id: entryIds.get(row.ra_game_id) ?? null })),
    { onConflict: "user_id,ra_game_id" },
  );
  if (error?.code === UNIQUE_VIOLATION)
    return fail("Um desses jogos da biblioteca já está ligado a outro jogo do RetroAchievements");
  if (error) return fail("Não foi possível ligar os jogos. Confira se eles ainda estão na sua biblioteca.");

  revalidateRetro();
  return ok({ linked: rows.filter(({ ra_game_id }) => entryIds.get(ra_game_id)).length });
}
