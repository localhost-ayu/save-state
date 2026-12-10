import { describe, expect, it } from "vitest";
import type { Tables } from "@/types/database";
import {
  buildExportJson,
  buildLibraryCsv,
  csvCell,
  exportFilename,
  lastPlaythrough,
  mediaPaths,
  type ExportGame,
  type ExportRows,
} from "./lib";

function entry(overrides: Partial<Tables<"library_entries">> = {}) {
  return {
    id: "e1",
    game_id: "g1",
    status: "completed",
    platform: "PS5",
    rating: 8.5,
    is_platinum: true,
    ownership: ["physical", "digital"],
    custom_cover_path: null,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  } as Tables<"library_entries">;
}

function playthrough(overrides: Partial<Tables<"playthroughs">> = {}) {
  return {
    id: "p1",
    library_entry_id: "e1",
    started_on: null,
    started_precision: "day",
    finished_on: null,
    finished_precision: "day",
    hours: null,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  } as Tables<"playthroughs">;
}

const game = (id: string, title: string) => ({ id, title }) as ExportGame;

function csvLines(csv: string) {
  return csv.replace(/^﻿/, "").trimEnd().split("\r\n");
}

describe("csvCell", () => {
  it.each([
    [null, ""],
    ["plain", "plain"],
    [8.5, "8.5"],
    ["a, b", '"a, b"'],
    ['say "hi"', '"say ""hi"""'],
    ["line\nbreak", '"line\nbreak"'],
    ["=HYPERLINK(1)", "'=HYPERLINK(1)"],
    ["+1", "'+1"],
    ["-cmd", "'-cmd"],
    ["@SUM(A1)", "'@SUM(A1)"],
    ["\tx", "'\tx"],
    ["\rx", '"\'\rx"'],
    ["=1,2", '"\'=1,2"'],
  ])("%j -> %j", (input, expected) => {
    expect(csvCell(input)).toBe(expected);
  });

  it("does not prefix numbers", () => {
    expect(csvCell(-3)).toBe("-3");
  });
});

describe("lastPlaythrough", () => {
  it("prefers the most recent finish or start", () => {
    const old = playthrough({ id: "old", started_on: "2024-01-01", finished_on: "2024-03-01" });
    const open = playthrough({ id: "open", started_on: "2025-05-01" });
    expect(lastPlaythrough([old, open])?.id).toBe("open");
  });

  it("falls back to creation date for undated runs", () => {
    const dated = playthrough({ id: "dated", started_on: "2024-01-01" });
    const undated = playthrough({ id: "undated", created_at: "2025-02-01T10:00:00Z" });
    expect(lastPlaythrough([dated, undated])?.id).toBe("undated");
  });

  it("returns undefined without playthroughs", () => {
    expect(lastPlaythrough([])).toBeUndefined();
  });
});

describe("buildLibraryCsv", () => {
  it("starts with a BOM and uses CRLF", () => {
    const csv = buildLibraryCsv({ entries: [], games: [], playthroughs: [] });
    expect(csv.startsWith("﻿Título,")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(csvLines(csv)).toHaveLength(1);
  });

  it("writes one row per entry with totals and last playthrough dates", () => {
    const csv = buildLibraryCsv({
      entries: [entry()],
      games: [game("g1", 'Zelda, "TOTK"')],
      playthroughs: [
        playthrough({ hours: 10.1, started_on: "2024-01-01", finished_on: "2024-02-01" }),
        playthrough({
          id: "p2",
          hours: 20.2,
          started_on: "2025-03-01",
          started_precision: "month",
          finished_on: "2025-01-01",
          finished_precision: "year",
        }),
        playthrough({ id: "other", library_entry_id: "e2", hours: 99 }),
      ],
    });
    expect(csvLines(csv)[1]).toBe('"Zelda, ""TOTK""",PS5,Finalizado,8.5,Sim,"Mídia física, Digital",30.3,2025-03,2025');
  });

  it("leaves empty cells for missing data", () => {
    const csv = buildLibraryCsv({
      entries: [entry({ platform: null, rating: null, is_platinum: false, ownership: [], status: "backlog" })],
      games: [game("g1", "Hades")],
      playthroughs: [],
    });
    expect(csvLines(csv)[1]).toBe("Hades,,Backlog,,Não,,0,,");
  });

  it("neutralizes formulas in user text and sorts by title", () => {
    const csv = buildLibraryCsv({
      entries: [entry({ id: "a", game_id: "g1", platform: "=cmd()" }), entry({ id: "b", game_id: "g2" })],
      games: [game("g1", "Zoo"), game("g2", "@Alpha")],
      playthroughs: [],
    });
    const [, first, second] = csvLines(csv);
    expect(first.startsWith("'@Alpha,")).toBe(true);
    expect(second.startsWith("Zoo,'=cmd(),")).toBe(true);
  });
});

describe("mediaPaths", () => {
  it("collects unique own profile, theme, cover and screenshot paths", () => {
    const profile = {
      id: "u",
      avatar_path: "u/avatars/a.webp",
      banner_path: "other/banners/x.webp",
      background_path: "u/backgrounds/b.webp",
      theme: { background: { imagePath: "u/backgrounds/b.webp" } },
    } as unknown as Tables<"profiles">;
    const paths = mediaPaths({
      profile,
      entries: [entry({ custom_cover_path: "u/covers/c.webp" }), entry({ id: "e2" })],
      screenshots: [
        { storage_path: "u/screenshots/s.webp" },
        { storage_path: "uu/screenshots/t.webp" },
      ] as Tables<"screenshots">[],
    });
    expect(paths).toEqual(["u/avatars/a.webp", "u/backgrounds/b.webp", "u/covers/c.webp", "u/screenshots/s.webp"]);
  });

  it("ignores a malformed theme", () => {
    const profile = { theme: "oops", avatar_path: null } as unknown as Tables<"profiles">;
    expect(mediaPaths({ profile, entries: [], screenshots: [] })).toEqual([]);
  });
});

describe("buildExportJson", () => {
  it("splits the theme out of the profile and attaches media", () => {
    const rows = {
      profile: { id: "u", username: "nana", theme: { accent: "#fff" } },
      entries: [],
      games: [],
      playthroughs: [],
      reviews: [],
      journal: [],
      screenshots: [],
      wrappedPicks: [],
    } as unknown as ExportRows;
    const media = [{ path: "u/avatars/a.webp", url: "https://signed" }];
    const json = buildExportJson(
      rows,
      { email: "nana@example.com" },
      media,
      "2026-12-10T12:00:00Z",
      "2026-12-17T12:00:00Z",
    );
    expect(json.profile).toEqual({ id: "u", username: "nana" });
    expect(json.account).toEqual({ email: "nana@example.com" });
    expect(json.theme).toEqual({ accent: "#fff" });
    expect(json.media).toEqual({ expiresAt: "2026-12-17T12:00:00Z", files: media });
    expect(Object.keys(json)).toEqual([
      "format",
      "version",
      "exportedAt",
      "account",
      "profile",
      "theme",
      "library",
      "games",
      "playthroughs",
      "reviews",
      "journal",
      "screenshots",
      "wrappedPicks",
      "media",
    ]);
  });
});

describe("exportFilename", () => {
  it("includes username, date and extension", () => {
    expect(exportFilename("nana", "2026-12-10", "csv")).toBe("save-state-nana-2026-12-10.csv");
  });
});
