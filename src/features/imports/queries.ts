import "server-only";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { entryKey, type LibrarySnapshot } from "./lib";
import type { SteamEntry } from "./steam";

const PAGE_SIZE = 1000;

export async function getLibrarySnapshot(): Promise<LibrarySnapshot> {
  const user = await requireUser();
  const supabase = await createClient();
  const snapshot: LibrarySnapshot = { igdbIds: new Set(), keys: new Set(), steamAppIds: new Set() };

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("library_entries")
      .select("id, platform, steam_appid, game:games!inner(igdb_id, title)")
      .eq("user_id", user.id)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    for (const entry of data) {
      if (entry.game.igdb_id !== null) snapshot.igdbIds.add(entry.game.igdb_id);
      if (entry.steam_appid !== null) snapshot.steamAppIds.add(entry.steam_appid);
      snapshot.keys.add(entryKey(entry.game.title, entry.platform));
    }
    if (data.length < PAGE_SIZE) return snapshot;
  }
}

export async function getSteamId(): Promise<string | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("steam_accounts").select("steam_id").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return data?.steam_id ?? null;
}

export async function getSteamEntries(): Promise<SteamEntry[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const entries: SteamEntry[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("library_entries")
      .select("id, game_id, steam_appid, steam_minutes, game:games!inner(igdb_id)")
      .eq("user_id", user.id)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    for (const entry of data) {
      entries.push({
        id: entry.id,
        gameId: entry.game_id,
        igdbId: entry.game.igdb_id,
        steamAppId: entry.steam_appid,
        steamMinutes: entry.steam_minutes,
      });
    }
    if (data.length < PAGE_SIZE) return entries;
  }
}
