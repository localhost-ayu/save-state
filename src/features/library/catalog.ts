import "server-only";
import type { IgdbGame } from "@/lib/integrations/igdb/client";
import { createAdminClient } from "@/lib/supabase/admin";

export async function upsertIgdbGame(game: IgdbGame): Promise<string> {
  const ids = await upsertIgdbGames([game]);
  return ids.get(game.igdbId)!;
}

export async function upsertIgdbGames(games: IgdbGame[]): Promise<Map<number, string>> {
  if (games.length === 0) return new Map();
  const { data, error } = await createAdminClient()
    .from("games")
    .upsert(
      games.map((game) => ({
        source: "igdb" as const,
        igdb_id: game.igdbId,
        title: game.title,
        slug: game.slug,
        summary: game.summary,
        cover_url: game.coverUrl,
        release_date: game.releaseDate,
        platforms: game.platforms,
        genres: game.genres,
        franchise: game.franchise,
      })),
      { onConflict: "igdb_id" },
    )
    .select("id, igdb_id");
  if (error) throw error;
  return new Map(data.map((row) => [row.igdb_id!, row.id]));
}
