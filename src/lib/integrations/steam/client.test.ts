import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOwnedGames, isSteamAvailable, resolveVanityUrl } from "./client";

function mockSteam(body: unknown, status = 200) {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("steam client", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test");
    vi.stubEnv("STEAM_WEB_API_KEY", "key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("resolves a vanity url", async () => {
    const fetchMock = mockSteam({ response: { steamid: "76561197960287930", success: 1 } });
    await expect(resolveVanityUrl("gabelogannewell")).resolves.toBe("76561197960287930");
    expect(fetchMock.mock.calls[0][0]).toContain("ISteamUser/ResolveVanityURL/v1/?key=key");
    expect(fetchMock.mock.calls[0][0]).toContain("vanityurl=gabelogannewell");
  });

  it("returns null when the vanity url does not exist", async () => {
    mockSteam({ response: { success: 42, message: "No match" } });
    await expect(resolveVanityUrl("nobody")).resolves.toBeNull();
  });

  it("lists owned games with playtime", async () => {
    const fetchMock = mockSteam({
      response: {
        game_count: 3,
        games: [
          { appid: 620, name: "Portal 2", playtime_forever: 840, playtime_2weeks: 30 },
          { appid: 1145360, name: "Hades", playtime_forever: 0 },
          { appid: 999, playtime_forever: 10 },
        ],
      },
    });
    await expect(getOwnedGames("76561197960287930")).resolves.toEqual([
      { appid: 620, name: "Portal 2", minutes: 840, recentMinutes: 30 },
      { appid: 1145360, name: "Hades", minutes: 0, recentMinutes: 0 },
    ]);
    const url = fetchMock.mock.calls[0][0];
    expect(url).toContain("IPlayerService/GetOwnedGames/v1/");
    expect(url).toContain("include_appinfo=1");
    expect(url).toContain("include_played_free_games=1");
  });

  it("returns an empty list for a private profile", async () => {
    mockSteam({ response: {} });
    await expect(getOwnedGames("76561197960287930")).resolves.toEqual([]);
  });

  it("throws without leaking the key when steam fails", async () => {
    mockSteam({}, 500);
    await expect(getOwnedGames("76561197960287930")).rejects.toThrow("Steam IPlayerService/GetOwnedGames failed: 500");
  });

  it("is available only with the key", async () => {
    expect(isSteamAvailable()).toBe(true);
    vi.resetModules();
    vi.stubEnv("STEAM_WEB_API_KEY", "");
    const fresh = await import("./client");
    expect(fresh.isSteamAvailable()).toBe(false);
    await expect(fresh.getOwnedGames("76561197960287930")).rejects.toThrow("STEAM_WEB_API_KEY");
  });
});
