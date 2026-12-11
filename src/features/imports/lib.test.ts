import { describe, expect, it } from "vitest";
import type { IgdbGame } from "@/lib/integrations/igdb/client";
import {
  buildPreview,
  claimEntry,
  classifyMatch,
  entryKey,
  playthroughFromRow,
  type LibrarySnapshot,
  type ParsedRow,
} from "./lib";
import type { ImportRow } from "./schemas";

function game(igdbId: number, title: string, platforms: string[] = []): IgdbGame {
  return {
    igdbId,
    title,
    slug: null,
    summary: "long text",
    coverUrl: null,
    releaseDate: null,
    platforms,
    genres: [],
    franchise: null,
  };
}

function row(overrides: Partial<ImportRow> = {}): ImportRow {
  return {
    title: "Hades",
    platform: null,
    status: "backlog",
    rating: null,
    isPlatinum: false,
    ownership: [],
    startedOn: null,
    startedPrecision: "day",
    finishedOn: null,
    finishedPrecision: "day",
    hours: null,
    review: null,
    ...overrides,
  };
}

function snapshot(igdbIds: number[] = [], keys: string[] = [], steamAppIds: number[] = []): LibrarySnapshot {
  return { igdbIds: new Set(igdbIds), keys: new Set(keys), steamAppIds: new Set(steamAppIds) };
}

describe("entryKey", () => {
  it("ignores case, accents, punctuation and spacing", () => {
    expect(entryKey("Pokémon: Red", "Game Boy")).toBe(entryKey("pokemon red", "gameboy"));
    expect(entryKey("Hades", null)).not.toBe(entryKey("Hades", "PC"));
    expect(entryKey("ペルソナ5", null)).not.toBe(entryKey("ドラクエ5", null));
  });
});

describe("classifyMatch", () => {
  it("is none without results", () => {
    expect(classifyMatch("Hades", null, [])).toEqual({ kind: "none" });
  });

  it("matches a single exact title", () => {
    const match = classifyMatch("hades", null, [game(1, "Hades"), game(2, "Hades II")]);
    expect(match).toEqual({
      kind: "matched",
      game: { igdbId: 1, title: "Hades", coverUrl: null, releaseDate: null, platforms: [] },
    });
  });

  it("uses the platform to break ties between exact titles", () => {
    const results = [game(1, "Resident Evil 2", ["PS1"]), game(2, "Resident Evil 2", ["PS4", "PC"])];
    expect(classifyMatch("Resident Evil 2", "ps4", results)).toMatchObject({ kind: "matched", game: { igdbId: 2 } });
    expect(classifyMatch("Resident Evil 2", null, results)).toMatchObject({
      kind: "ambiguous",
      candidates: [{ igdbId: 1 }, { igdbId: 2 }],
    });
  });

  it("is ambiguous when nothing matches exactly, capped at five candidates", () => {
    const results = Array.from({ length: 8 }, (_, index) => game(index + 1, `Zelda ${index}`));
    const match = classifyMatch("Zelda", null, results);
    expect(match.kind).toBe("ambiguous");
    expect(match.kind === "ambiguous" && match.candidates).toHaveLength(5);
  });
});

describe("claimEntry", () => {
  it("rejects games already in the library by igdb id", () => {
    expect(claimEntry(snapshot([7]), row({ platform: "PS5" }), 7)).toBe(false);
  });

  it("rejects manual games by title and platform", () => {
    const library = snapshot([], [entryKey("Hades", "PC")]);
    expect(claimEntry(library, row({ title: "HADES", platform: "pc" }), null)).toBe(false);
    expect(claimEntry(library, row({ platform: "Switch" }), null)).toBe(true);
  });

  it("rejects games already imported from the same steam app", () => {
    const library = snapshot([], [], [620]);
    expect(claimEntry(library, row({ title: "Portal 2", platform: "PC" }), null, 620)).toBe(false);
    expect(claimEntry(library, row({ title: "Portal", platform: "PC" }), null, 400)).toBe(true);
    expect(claimEntry(library, row({ title: "Portal Remix", platform: "PC" }), null, 400)).toBe(false);
  });

  it("rejects repeated rows from the same file", () => {
    const library = snapshot();
    expect(claimEntry(library, row(), 1)).toBe(true);
    expect(claimEntry(library, row({ platform: "PC" }), 1)).toBe(false);
    expect(claimEntry(library, row(), null)).toBe(false);
  });
});

describe("buildPreview", () => {
  const parsed: ParsedRow[] = [
    { rowNumber: 1, row: row(), errors: [] },
    { rowNumber: 2, row: row({ title: "Celeste" }), errors: [] },
    { rowNumber: 3, row: null, errors: ["Título obrigatório"] },
    { rowNumber: 4, row: row({ title: "Hades" }), errors: [] },
  ];

  it("classifies rows with mocked igdb results and flags duplicates", () => {
    const results = new Map([
      [1, [game(1, "Hades")]],
      [2, [game(5, "Celeste")]],
      [4, [game(1, "Hades")]],
    ]);
    const preview = buildPreview(parsed, snapshot([5]), results);
    expect(preview.map(({ match, duplicate }) => [match.kind, duplicate])).toEqual([
      ["matched", false],
      ["matched", true],
      ["none", false],
      ["matched", true],
    ]);
  });

  it("falls back to manual entries without igdb", () => {
    const preview = buildPreview(parsed, snapshot(), null);
    expect(preview.map(({ match }) => match.kind)).toEqual(["none", "none", "none", "none"]);
  });

  it("matches rows with an igdb id exactly and falls back to the title search otherwise", () => {
    const withIds: ParsedRow[] = [
      { rowNumber: 1, row: row({ title: "Elden Ring" }), errors: [], igdbId: 119133 },
      { rowNumber: 2, row: row({ title: "Unknown" }), errors: [], igdbId: 999 },
      { rowNumber: 3, row: row({ title: "Celeste" }), errors: [], igdbId: 5 },
    ];
    const byId = new Map([
      [119133, game(119133, "ELDEN RING")],
      [5, game(5, "Celeste")],
    ]);
    const preview = buildPreview(withIds, snapshot([5]), new Map([[2, [game(7, "Unknown")]]]), byId);
    expect(preview.map(({ match, duplicate }) => [match.kind === "matched" && match.game.igdbId, duplicate])).toEqual([
      [119133, false],
      [7, false],
      [5, true],
    ]);
  });
});

describe("playthroughFromRow", () => {
  it("skips rows without dates or hours", () => {
    expect(playthroughFromRow(row({ status: "completed" }))).toBeNull();
  });

  it("closes finished runs with the row status as outcome", () => {
    expect(
      playthroughFromRow(
        row({ status: "dropped", startedOn: "2024-01-01", finishedOn: "2024-02-01", finishedPrecision: "month" }),
      ),
    ).toEqual({
      started_on: "2024-01-01",
      started_precision: "day",
      finished_on: "2024-02-01",
      finished_precision: "month",
      outcome: "dropped",
      hours: null,
    });
  });

  it("skips finished games that only have a start date", () => {
    expect(playthroughFromRow(row({ status: "completed", startedOn: "2024-01-01" }))).toBeNull();
    expect(playthroughFromRow(row({ status: "dropped", startedOn: "2024-01-01" }))).toBeNull();
    expect(playthroughFromRow(row({ status: "paused", startedOn: "2024-01-01" }))).toMatchObject({ outcome: null });
    expect(playthroughFromRow(row({ status: "completed", startedOn: "2024-01-01", hours: 5 }))).toMatchObject({
      hours: 5,
    });
  });

  it("keeps hours-only runs open", () => {
    expect(playthroughFromRow(row({ status: "playing", hours: 3 }))).toMatchObject({ outcome: null, hours: 3 });
  });
});
