import { STATUS_LABELS, OWNERSHIP_LABELS } from "@/features/library/constants";
import { totalHours } from "@/features/playthroughs/lib";
import type { DatePrecision, Tables } from "@/types/database";

export type ExportFormat = "json" | "csv";

type Entry = Tables<"library_entries">;
export type ExportGame = Pick<
  Tables<"games">,
  | "id"
  | "source"
  | "igdb_id"
  | "title"
  | "slug"
  | "summary"
  | "cover_url"
  | "release_date"
  | "platforms"
  | "genres"
  | "franchise"
>;
type Playthrough = Tables<"playthroughs">;
type Screenshot = Tables<"screenshots">;

export type ExportRows = {
  profile: Tables<"profiles">;
  entries: Entry[];
  games: ExportGame[];
  playthroughs: Playthrough[];
  reviews: Tables<"reviews">[];
  journal: Tables<"journal_entries">[];
  screenshots: Screenshot[];
  wrappedPicks: Tables<"wrapped_picks">[];
};

export type SignedMedia = { path: string; url: string | null };

export function exportFilename(username: string, today: string, format: ExportFormat) {
  return `save-state-${username}-${today}.${format}`;
}

/** Every Storage path the user owns that appears in their data. */
export function mediaPaths(rows: Pick<ExportRows, "profile" | "entries" | "screenshots">) {
  const { profile } = rows;
  const backgroundImage = (profile.theme as { background?: { imagePath?: unknown } } | null)?.background?.imagePath;
  const paths = [
    profile.avatar_path,
    profile.banner_path,
    profile.background_path,
    typeof backgroundImage === "string" ? backgroundImage : null,
    ...rows.entries.map((entry) => entry.custom_cover_path),
    ...rows.screenshots.map((screenshot) => screenshot.storage_path),
  ];
  const own = paths.filter((path): path is string => Boolean(path?.startsWith(`${profile.id}/`)));
  return [...new Set(own)];
}

export function buildExportJson(
  rows: ExportRows,
  account: { email: string | null },
  media: SignedMedia[],
  exportedAt: string,
  mediaExpiresAt: string,
) {
  const { theme, ...profile } = rows.profile;
  return {
    format: "save-state-export",
    version: 1,
    exportedAt,
    account,
    profile,
    theme,
    library: rows.entries,
    games: rows.games,
    playthroughs: rows.playthroughs,
    reviews: rows.reviews,
    journal: rows.journal,
    screenshots: rows.screenshots,
    wrappedPicks: rows.wrappedPicks,
    media: { expiresAt: mediaExpiresAt, files: media },
  };
}

export function csvCell(value: string | number | null) {
  if (value === null) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function partialDate(date: string | null, precision: DatePrecision) {
  if (!date) return null;
  return precision === "year" ? date.slice(0, 4) : precision === "month" ? date.slice(0, 7) : date;
}

function playthroughSortKey(playthrough: Playthrough) {
  return playthrough.finished_on ?? playthrough.started_on ?? playthrough.created_at.slice(0, 10);
}

export function lastPlaythrough(playthroughs: Playthrough[]) {
  return [...playthroughs].sort(
    (a, b) => playthroughSortKey(b).localeCompare(playthroughSortKey(a)) || b.created_at.localeCompare(a.created_at),
  )[0];
}

const CSV_HEADER = [
  "Título",
  "Plataforma",
  "Status",
  "Nota",
  "Platina",
  "Posse",
  "Horas totais",
  "Início da última jogatina",
  "Fim da última jogatina",
];

export function buildLibraryCsv(rows: Pick<ExportRows, "entries" | "games" | "playthroughs">) {
  const titles = new Map(rows.games.map((game) => [game.id, game.title]));
  const lines = rows.entries
    .map((entry) => {
      const playthroughs = rows.playthroughs.filter((playthrough) => playthrough.library_entry_id === entry.id);
      const last = lastPlaythrough(playthroughs);
      return [
        titles.get(entry.game_id) ?? "",
        entry.platform,
        STATUS_LABELS[entry.status],
        entry.rating,
        entry.is_platinum ? "Sim" : "Não",
        entry.ownership.map((type) => OWNERSHIP_LABELS[type]).join(", "),
        Math.round(totalHours(playthroughs) * 10) / 10,
        last ? partialDate(last.started_on, last.started_precision) : null,
        last ? partialDate(last.finished_on, last.finished_precision) : null,
      ];
    })
    .sort((a, b) => String(a[0]).localeCompare(String(b[0]), "pt-BR"));

  return "﻿" + [CSV_HEADER, ...lines].map((line) => line.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
