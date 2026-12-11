import "server-only";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/media";
import { mediaPaths, type ExportGame, type ExportRows, type SignedMedia } from "./lib";

export const MEDIA_URL_TTL_SECONDS = 7 * 24 * 60 * 60;

const PAGE_SIZE = 1000;

const ENTRY_FIELDS = `*, game:games!inner(id, source, igdb_id, title, slug, summary, cover_url, release_date,
  platforms, genres, franchise)`;

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

/** PostgREST caps responses at max_rows, so a full export reads page by page. */
async function readAll<T>(page: (from: number, to: number) => Page<T>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

export async function getExportRows(userId: string): Promise<ExportRows> {
  const supabase = await createClient();
  const [profile, entries, playthroughs, reviews, journal, screenshots, wrappedPicks] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).single(),
    readAll((from, to) =>
      supabase
        .from("library_entries")
        .select(ENTRY_FIELDS)
        .eq("user_id", userId)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      supabase.from("playthroughs").select("*").eq("user_id", userId).order("created_at").order("id").range(from, to),
    ),
    readAll((from, to) =>
      supabase
        .from("reviews")
        .select("*")
        .eq("user_id", userId)
        .order("created_at")
        .order("library_entry_id")
        .range(from, to),
    ),
    readAll((from, to) =>
      supabase
        .from("journal_entries")
        .select("*")
        .eq("user_id", userId)
        .order("entry_date")
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      supabase.from("screenshots").select("*").eq("user_id", userId).order("created_at").order("id").range(from, to),
    ),
    supabase.from("wrapped_picks").select("*").eq("user_id", userId).order("year"),
  ]);
  if (profile.error) throw profile.error;
  if (wrappedPicks.error) throw wrappedPicks.error;

  const games = new Map<string, ExportGame>();
  const entryRows = entries.map(({ game, ...entry }) => {
    games.set(game.id, game);
    return entry;
  });
  return {
    profile: profile.data,
    entries: entryRows,
    games: [...games.values()].sort((a, b) => a.title.localeCompare(b.title, "pt-BR")),
    playthroughs,
    reviews,
    journal,
    screenshots,
    wrappedPicks: wrappedPicks.data,
  };
}

export async function signExportMedia(rows: ExportRows): Promise<SignedMedia[]> {
  const paths = mediaPaths(rows);
  if (!paths.length) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, MEDIA_URL_TTL_SECONDS);
  if (error) throw error;
  return data.map((item, index) => ({ path: item.path ?? paths[index], url: item.signedUrl || null }));
}
