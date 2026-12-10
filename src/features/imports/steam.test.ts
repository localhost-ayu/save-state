import { describe, expect, it } from "vitest";
import type { IgdbGame } from "@/lib/integrations/igdb/client";
import type { SteamGame } from "@/lib/integrations/steam/client";
import { entryKey, type LibrarySnapshot } from "./lib";
import { buildSteamPreview, parseSteamProfile, planSteamSync, steamStatus, type SteamEntry } from "./steam";

const ID64 = "76561197960287930";

function steam(appid: number, name: string, minutes = 0, recentMinutes = 0): SteamGame {
  return { appid, name, minutes, recentMinutes };
}

function igdb(igdbId: number, title: string, platforms: string[] = []): IgdbGame {
  return {
    igdbId,
    title,
    slug: null,
    summary: null,
    coverUrl: null,
    releaseDate: null,
    platforms,
    genres: [],
    franchise: null,
  };
}

function snapshot(overrides: Partial<LibrarySnapshot> = {}): LibrarySnapshot {
  return { igdbIds: new Set(), keys: new Set(), steamAppIds: new Set(), ...overrides };
}

function entry(overrides: Partial<SteamEntry> = {}): SteamEntry {
  return { id: "entry", gameId: "game", igdbId: null, steamAppId: null, steamMinutes: null, ...overrides };
}

describe("parseSteamProfile", () => {
  it.each([
    [`https://steamcommunity.com/profiles/${ID64}/`, { steamId: ID64 }],
    [`steamcommunity.com/profiles/${ID64}`, { steamId: ID64 }],
    [`http://www.steamcommunity.com/profiles/${ID64}?l=portuguese`, { steamId: ID64 }],
    [`  ${ID64} `, { steamId: ID64 }],
    ["https://steamcommunity.com/id/gabelogannewell/", { vanity: "gabelogannewell" }],
    ["STEAMCOMMUNITY.COM/ID/Gabe_Newell-1", { vanity: "Gabe_Newell-1" }],
    ["gabelogannewell", { vanity: "gabelogannewell" }],
  ])("reads %s", (input, expected) => {
    expect(parseSteamProfile(input)).toEqual(expected);
  });

  it.each([
    "",
    "https://steamcommunity.com/profiles/gabelogannewell",
    "https://example.com/id/gabelogannewell",
    "https://steamcommunity.com/id/gabe/games",
    "has spaces",
    "a".repeat(33),
  ])("rejects %j", (input) => {
    expect(parseSteamProfile(input)).toBeNull();
  });

  it("treats an id64 under /id/ as a vanity name", () => {
    expect(parseSteamProfile(`steamcommunity.com/id/${ID64}`)).toEqual({ vanity: ID64 });
  });
});

describe("steamStatus", () => {
  it("suggests backlog, playing or paused from playtime", () => {
    expect(steamStatus({ minutes: 0, recentMinutes: 0 })).toBe("backlog");
    expect(steamStatus({ minutes: 120, recentMinutes: 30 })).toBe("playing");
    expect(steamStatus({ minutes: 120, recentMinutes: 0 })).toBe("paused");
  });
});

describe("buildSteamPreview", () => {
  it("matches by app id first and falls back to title search", () => {
    const games = [steam(620, "Portal 2", 840), steam(1145360, "Hades"), steam(9, "Obscure Jam Game")];
    const preview = buildSteamPreview(
      games,
      snapshot(),
      new Map([[620, igdb(72, "Portal 2: Special Edition")]]),
      new Map([[1145360, [igdb(113112, "Hades", ["PC"]), igdb(1, "Hades II")]]]),
    );

    expect(preview.map(({ appid, minutes, match }) => ({ appid, minutes, match }))).toMatchObject([
      { appid: 620, minutes: 840, match: { kind: "matched", game: { igdbId: 72 } } },
      { appid: 1145360, minutes: 0, match: { kind: "matched", game: { igdbId: 113112 } } },
      { appid: 9, minutes: 0, match: { kind: "none" } },
    ]);
    expect(preview[0].row).toMatchObject({
      title: "Portal 2",
      platform: "PC",
      status: "paused",
      ownership: ["digital"],
    });
    expect(preview[0].row?.hours).toBeNull();
  });

  it("works without igdb", () => {
    const [row] = buildSteamPreview([steam(620, "Portal 2")], snapshot(), new Map(), null);
    expect(row.match).toEqual({ kind: "none" });
    expect(row.duplicate).toBe(false);
  });

  it("flags games already in the library by app id, igdb id or title", () => {
    const library = snapshot({
      steamAppIds: new Set([620]),
      igdbIds: new Set([113112]),
      keys: new Set([entryKey("Celeste", "PC")]),
    });
    const games = [steam(620, "Portal 2"), steam(1145360, "Hades"), steam(504230, "Celeste"), steam(400, "Portal")];
    const preview = buildSteamPreview(games, library, new Map([[1145360, igdb(113112, "Hades")]]), null);
    expect(preview.map(({ duplicate }) => duplicate)).toEqual([true, true, true, false]);
  });
});

describe("planSteamSync", () => {
  it("updates only steam hours for games linked by app id", () => {
    const { updates, fresh } = planSteamSync(
      [steam(620, "Portal 2", 900), steam(400, "Portal", 60)],
      [
        entry({ id: "a", gameId: "g-a", steamAppId: 620, steamMinutes: 840 }),
        entry({ id: "b", steamAppId: 400, steamMinutes: 60 }),
      ],
      new Map(),
    );
    expect(updates).toEqual([{ id: "a", game_id: "g-a", steam_appid: 620, steam_minutes: 900 }]);
    expect(fresh).toEqual([]);
  });

  it("links existing entries by igdb id and returns the rest as new", () => {
    const { updates, fresh } = planSteamSync(
      [steam(1145360, "Hades", 30), steam(1145350, "Hades Soundtrack", 0), steam(9, "New Game", 5)],
      [entry({ id: "hades", gameId: "g-hades", igdbId: 113112 })],
      new Map([
        [1145360, 113112],
        [1145350, 113112],
      ]),
    );
    expect(updates).toEqual([{ id: "hades", game_id: "g-hades", steam_appid: 1145360, steam_minutes: 30 }]);
    expect(fresh.map(({ appid }) => appid)).toEqual([1145350, 9]);
  });

  it("does not relink an entry that already has another app id", () => {
    const { updates, fresh } = planSteamSync(
      [steam(2, "Remaster", 10)],
      [entry({ igdbId: 5, steamAppId: 1, steamMinutes: 0 })],
      new Map([[2, 5]]),
    );
    expect(updates).toEqual([]);
    expect(fresh.map(({ appid }) => appid)).toEqual([2]);
  });
});
