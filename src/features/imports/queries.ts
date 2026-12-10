import "server-only";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { entryKey, type LibrarySnapshot } from "./lib";

const PAGE_SIZE = 1000;

export async function getLibrarySnapshot(): Promise<LibrarySnapshot> {
  const user = await requireUser();
  const supabase = await createClient();
  const snapshot: LibrarySnapshot = { igdbIds: new Set(), keys: new Set() };

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("library_entries")
      .select("id, platform, game:games!inner(igdb_id, title)")
      .eq("user_id", user.id)
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    for (const entry of data) {
      if (entry.game.igdb_id !== null) snapshot.igdbIds.add(entry.game.igdb_id);
      snapshot.keys.add(entryKey(entry.game.title, entry.platform));
    }
    if (data.length < PAGE_SIZE) return snapshot;
  }
}
