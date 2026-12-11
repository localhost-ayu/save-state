import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  GALLERY_PAGE_SIZE,
  afterGalleryCursor,
  encodeGalleryCursor,
  galleryFacets,
  yearRange,
  type GalleryCursor,
} from "./lib";
import type { GalleryFilters } from "./schemas";

const SHOT_FIELDS =
  "id, storage_path, caption, width, height, is_private, show_on_profile, created_at, entry:library_entries!inner(id, game:games!inner(title))";

export type GalleryOwner = { userId: string; publicOnly: boolean };

export async function getGalleryPage(
  { userId, publicOnly }: GalleryOwner,
  filters: GalleryFilters = {},
  cursor?: GalleryCursor,
) {
  const supabase = await createClient();
  let query = supabase
    .from("screenshots")
    .select(SHOT_FIELDS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(GALLERY_PAGE_SIZE + 1);

  if (publicOnly) query = query.eq("is_private", false);
  if (filters.entryId) query = query.eq("library_entry_id", filters.entryId);
  if (filters.year) {
    const { from, to } = yearRange(filters.year);
    query = query.gte("created_at", from).lt("created_at", to);
  }
  if (cursor) query = query.or(afterGalleryCursor(cursor));

  const { data, error } = await query;
  if (error) throw error;
  const shots = data.slice(0, GALLERY_PAGE_SIZE);
  const last = shots.at(-1);
  return { shots, nextCursor: data.length > GALLERY_PAGE_SIZE && last ? encodeGalleryCursor(last) : null };
}

export async function getGalleryFacets({ userId, publicOnly }: GalleryOwner) {
  const supabase = await createClient();
  let query = supabase
    .from("screenshots")
    .select("created_at, entry:library_entries!inner(id, game:games!inner(title))")
    .eq("user_id", userId);
  if (publicOnly) query = query.eq("is_private", false);

  const { data, error } = await query;
  if (error) throw error;
  return galleryFacets(data);
}

export type GalleryPage = Awaited<ReturnType<typeof getGalleryPage>>;
export type GalleryShot = GalleryPage["shots"][number];
export type GalleryFacets = Awaited<ReturnType<typeof getGalleryFacets>>;
