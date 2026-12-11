import { z } from "zod";
import type { GameStatus } from "@/types/database";
import { GAME_STATUSES } from "./constants";

export const LIBRARY_PAGE_SIZE = 48;

export type LibraryFilter = GameStatus | "platinum";
export type LibraryCursor = { updatedAt: string; id: string };

export const cursorSchema = z
  .string()
  .max(100)
  .transform((value) => value.split("|"))
  .pipe(z.tuple([z.iso.datetime({ offset: true }), z.uuid()]))
  .transform(([updatedAt, id]): LibraryCursor => ({ updatedAt, id }));

export function encodeCursor(entry: { updated_at: string; id: string }) {
  return `${entry.updated_at}|${entry.id}`;
}

export function afterCursor({ updatedAt, id }: LibraryCursor, idColumn = "id") {
  return `updated_at.lt."${updatedAt}",and(updated_at.eq."${updatedAt}",${idColumn}.lt.${id})`;
}

export function escapeLike(term: string) {
  return term.replaceAll("*", "").replace(/[\\%_]/g, "\\$&");
}

export function countByFilter(rows: Array<{ status: GameStatus; is_platinum: boolean }>) {
  const counts = { all: rows.length, platinum: 0 } as Record<LibraryFilter | "all", number>;
  for (const status of GAME_STATUSES) counts[status] = 0;
  for (const row of rows) {
    counts[row.status] += 1;
    if (row.is_platinum) counts.platinum += 1;
  }
  return counts;
}
