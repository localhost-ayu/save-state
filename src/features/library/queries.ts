import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  LIBRARY_PAGE_SIZE,
  afterCursor,
  countByFilter,
  encodeCursor,
  escapeLike,
  type LibraryCursor,
  type LibraryFilter,
} from "./pagination";

const ENTRY_FIELDS = `
  id, status, status_changed_at, platform, ownership, rating, is_platinum, is_favorite, priority,
  expectation, custom_cover_path, cover_crop, board_position, updated_at,
  game:games!inner(id, title, cover_url, release_date, platforms),
  playthroughs(started_on, started_precision, finished_on, finished_precision, hours)
`;

export type LibraryFilters = { status?: LibraryFilter; search?: string };

async function selectEntries(filters: LibraryFilters, page?: { cursor?: LibraryCursor; limit: number }) {
  const user = await requireUser();
  const supabase = await createClient();

  let query = supabase
    .from("library_entries")
    .select(ENTRY_FIELDS)
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false });

  if (filters.status === "platinum") query = query.eq("is_platinum", true);
  else if (filters.status) query = query.eq("status", filters.status);
  if (filters.search) query = query.ilike("game.title", `%${escapeLike(filters.search)}%`);
  if (page?.cursor) query = query.or(afterCursor(page.cursor));
  if (page) query = query.limit(page.limit);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export function getLibrary(filters: LibraryFilters = {}) {
  return selectEntries(filters);
}

export async function getLibraryPage(filters: LibraryFilters, cursor?: LibraryCursor) {
  const rows = await selectEntries(filters, { cursor, limit: LIBRARY_PAGE_SIZE + 1 });
  const entries = rows.slice(0, LIBRARY_PAGE_SIZE);
  const last = entries.at(-1);
  return { entries, nextCursor: rows.length > LIBRARY_PAGE_SIZE && last ? encodeCursor(last) : null };
}

export async function getLibraryCounts(search?: string) {
  const user = await requireUser();
  const supabase = await createClient();

  let query = supabase
    .from("library_entries")
    .select("status, is_platinum, game:games!inner(id)")
    .eq("user_id", user.id);
  if (search) query = query.ilike("game.title", `%${escapeLike(search)}%`);

  const { data, error } = await query;
  if (error) throw error;
  return countByFilter(data);
}

export type LibraryEntry = Awaited<ReturnType<typeof getLibrary>>[number];
export type LibraryPage = Awaited<ReturnType<typeof getLibraryPage>>;

export async function getEntryDetail(id: string) {
  const user = await requireUser();
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("library_entries")
    .select(
      `id, status, platform, ownership, rating, is_platinum, is_favorite, expectation, priority,
       custom_cover_path, created_at, steam_minutes,
       game:games!inner(id, source, title, summary, cover_url, release_date, platforms, genres, franchise),
       review:reviews(body, is_private, updated_at),
       playthroughs(id, started_on, started_precision, finished_on, finished_precision, outcome, notes, hours),
       journal_entries(id, entry_date, title, body, content, is_private, created_at),
       screenshots(id, storage_path, caption, journal_entry_id, is_private, show_on_profile, width, height, created_at)`,
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .order("started_on", { referencedTable: "playthroughs", ascending: false, nullsFirst: false })
    .order("entry_date", { referencedTable: "journal_entries", ascending: false })
    .order("created_at", { referencedTable: "screenshots", ascending: true })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type EntryDetail = NonNullable<Awaited<ReturnType<typeof getEntryDetail>>>;
