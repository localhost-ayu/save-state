import { describe, expect, it } from "vitest";
import progress from "@/lib/integrations/retroachievements/__fixtures__/completion-progress.json";
import type { RawRetroGame } from "@/lib/integrations/retroachievements/client";
import { consoleKeys, suggestMatches, titleKey, toProgressRow, type MatchEntry } from "./lib";

const SYNCED_AT = "2026-12-10T15:00:00.000Z";
const rows = (progress.Results as RawRetroGame[]).map((game) => toProgressRow(game, SYNCED_AT));

function entry(id: string, title: string, platform: string | null, platforms: string[] = []): MatchEntry {
  return { id, title, platform, platforms };
}

describe("toProgressRow", () => {
  it("maps a mastered game", () => {
    expect(rows[1]).toEqual({
      ra_game_id: 355,
      title: "Legend of Zelda, The: A Link to the Past",
      console_id: 3,
      console_name: "SNES/Super Famicom",
      icon_url: "https://media.retroachievements.org/Images/085573.png",
      earned: 78,
      earned_hardcore: 78,
      total: 78,
      award: "mastered",
      awarded_at: "2023-09-12T23:10:05+00:00",
      last_unlock_at: "2023-09-12T23:10:05+00:00",
      synced_at: SYNCED_AT,
    });
  });

  it("keeps games without an award", () => {
    expect(rows[3]).toMatchObject({ earned: 34, total: 120, award: null, awarded_at: null });
  });

  it("fills missing counters and icon with defaults", () => {
    const row = toProgressRow(
      { GameID: 9, Title: "X", ConsoleID: 7, ConsoleName: "NES/Famicom", ImageIcon: null, MaxPossible: null },
      SYNCED_AT,
    );
    expect(row).toMatchObject({ icon_url: null, earned: 0, earned_hardcore: 0, total: 0, award: null });
  });
});

describe("titleKey", () => {
  it("ignores case, accents, punctuation and leading articles", () => {
    expect(titleKey("Pokémon Emerald Version")).toBe(titleKey("pokemon emerald version"));
    expect(titleKey("The Legend of Zelda: A Link to the Past")).toBe(
      titleKey("Legend of Zelda, The: A Link to the Past"),
    );
    expect(titleKey("Castlevania - Symphony of the Night")).toBe(titleKey("Castlevania: Symphony of the Night"));
  });

  it("moves trailing articles only before a subtitle or the end", () => {
    expect(titleKey("Lost Vikings, The")).toBe(titleKey("The Lost Vikings"));
    expect(titleKey("Hello, A Tale")).not.toBe(titleKey("Hello Tale"));
  });

  it("keeps hacks apart from the original game", () => {
    expect(titleKey("~Hack~ Super Mario World")).not.toBe(titleKey("Super Mario World"));
  });
});

describe("consoleKeys", () => {
  it("includes the RA name parts and the IGDB aliases", () => {
    const keys = consoleKeys(1, "Mega Drive / Genesis");
    expect(keys).toContain("genesis");
    expect(keys).toContain("megadrive");
    expect(keys).toContain("genesismegadrive");
    expect(keys).toContain("segamegadrivegenesis");
  });

  it("falls back to the RA name for unmapped consoles", () => {
    expect(consoleKeys(999, "Uzebox")).toEqual(new Set(["uzebox"]));
  });
});

describe("suggestMatches", () => {
  const entries = [
    entry("zelda-gba", "The Legend of Zelda: A Link to the Past", "GBA"),
    entry("zelda-snes", "The Legend of Zelda: A Link to the Past", "SNES"),
    entry("chrono", "Chrono Trigger", null, ["SNES", "PS1", "NDS"]),
    entry("emerald", "Pokémon Emerald", "GBA"),
    entry("sonic", "Sonic the Hedgehog", "Master System"),
  ];
  const [hack, zelda, sonic, emerald, chrono] = suggestMatches(rows, entries);

  it("puts the entry on the same console first", () => {
    expect(zelda.suggestions.map(({ entry, exact }) => [entry.id, exact])).toEqual([
      ["zelda-snes", true],
      ["zelda-gba", false],
    ]);
  });

  it("uses the catalog platforms when the entry has none", () => {
    expect(chrono.suggestions).toEqual([{ entry: entries[2], exact: true }]);
  });

  it("suggests a title match on another console as not exact", () => {
    expect(sonic.suggestions).toEqual([{ entry: entries[4], exact: false }]);
  });

  it("leaves games without a title match for manual linking", () => {
    expect(hack.suggestions).toEqual([]);
    expect(emerald.suggestions).toEqual([]);
  });

  it("handles an empty library", () => {
    expect(suggestMatches(rows, []).every(({ suggestions }) => suggestions.length === 0)).toBe(true);
  });
});
