import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MatchEntry } from "./lib";

const PAGE_SIZE = 1000;

export const PROGRESS_FIELDS =
  "ra_game_id, title, console_id, console_name, icon_url, earned, earned_hardcore, total, award, awarded_at, last_unlock_at, synced_at";

export async function getRetroAccount() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("retro_accounts")
    .select("username, ulid")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getRetroProgress(entryId: string) {
  if (!z.uuid().safeParse(entryId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("retro_progress")
    .select(PROGRESS_FIELDS)
    .eq("library_entry_id", entryId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type RetroProgress = NonNullable<Awaited<ReturnType<typeof getRetroProgress>>>;

export async function getMatchableEntries() {
  const user = await requireUser();
  const supabase = await createClient();
  const entries: MatchEntry[] = [];
  const linkedGameIds = new Set<number>();

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("library_entries")
      .select("id, platform, game:games!inner(title, platforms), retro:retro_progress(ra_game_id)")
      .eq("user_id", user.id)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    for (const entry of data) {
      if (entry.retro) linkedGameIds.add(entry.retro.ra_game_id);
      else
        entries.push({
          id: entry.id,
          title: entry.game.title,
          platform: entry.platform,
          platforms: entry.game.platforms,
        });
    }
    if (data.length < PAGE_SIZE) return { entries, linkedGameIds };
  }
}
