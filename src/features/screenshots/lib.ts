import { z } from "zod";
import { todayIso } from "@/lib/dates";

export const GALLERY_PAGE_SIZE = 24;
export const PROFILE_CAROUSEL_SIZE = 12;
export const MAX_BATCH_SIZE = 100;

export type GalleryCursor = { createdAt: string; id: string };

export const galleryCursorSchema = z
  .string()
  .max(100)
  .transform((value) => value.split("|"))
  .pipe(z.tuple([z.iso.datetime({ offset: true }), z.uuid()]))
  .transform(([createdAt, id]): GalleryCursor => ({ createdAt, id }));

export function encodeGalleryCursor(shot: { created_at: string; id: string }) {
  return `${shot.created_at}|${shot.id}`;
}

export function afterGalleryCursor({ createdAt, id }: GalleryCursor) {
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`;
}

export function yearRange(year: number) {
  return { from: `${year}-01-01T00:00:00-03:00`, to: `${year + 1}-01-01T00:00:00-03:00` };
}

export function profileCarousel<T extends { show_on_profile: boolean }>(shots: T[]) {
  return shots.some((shot) => shot.show_on_profile) ? shots.filter((shot) => shot.show_on_profile) : shots;
}

export function galleryFacets(rows: Array<{ created_at: string; entry: { id: string; game: { title: string } } }>) {
  const games = new Map<string, { id: string; title: string; count: number }>();
  const years = new Set<number>();
  for (const row of rows) {
    years.add(Number(todayIso(new Date(row.created_at)).slice(0, 4)));
    const game = games.get(row.entry.id) ?? { id: row.entry.id, title: row.entry.game.title, count: 0 };
    game.count += 1;
    games.set(row.entry.id, game);
  }
  return {
    total: rows.length,
    games: [...games.values()].sort((a, b) => a.title.localeCompare(b.title, "pt-BR")),
    years: [...years].sort((a, b) => b - a),
  };
}
