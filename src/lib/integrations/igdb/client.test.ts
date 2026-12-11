import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getGameById, getIgdbIdsBySteamAppIds } from "./client";

function mockIgdb(responses: (() => Response)[]) {
  const queries = vi.fn(() => (responses.shift() ?? (() => new Response(null, { status: 429 })))());
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.includes("oauth2") ? Response.json({ access_token: "token", expires_in: 3600 }) : queries(),
    ),
  );
  return queries;
}

describe("igdb query", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("SUPABASE_SECRET_KEY", "test");
    vi.stubEnv("IGDB_CLIENT_ID", "id");
    vi.stubEnv("IGDB_CLIENT_SECRET", "secret");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("waits and retries when rate limited", async () => {
    const rateLimited = () => new Response(null, { status: 429 });
    const queries = mockIgdb([rateLimited, rateLimited, () => Response.json([{ id: 7, name: "Hades" }])]);

    const game = getGameById(7);
    await vi.advanceTimersByTimeAsync(2000);
    await expect(game).resolves.toMatchObject({ igdbId: 7, title: "Hades" });
    expect(queries).toHaveBeenCalledTimes(3);
  });

  it("gives up after three retries", async () => {
    const queries = mockIgdb([]);

    const assertion = expect(getGameById(7)).rejects.toThrow("429");
    await vi.advanceTimersByTimeAsync(3000);
    await assertion;
    expect(queries).toHaveBeenCalledTimes(4);
  });
});

describe("getIgdbIdsBySteamAppIds", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test");
    vi.stubEnv("IGDB_CLIENT_ID", "id");
    vi.stubEnv("IGDB_CLIENT_SECRET", "secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("maps steam app ids to igdb games through external games", async () => {
    const queries = mockIgdb([
      () =>
        Response.json([
          { game: 1, uid: "1145360" },
          { game: 2, uid: "1145360" },
          { game: 3, uid: "620" },
          { uid: "400" },
        ]),
    ]);

    const ids = await getIgdbIdsBySteamAppIds([1145360, 620, 400]);
    expect(ids).toEqual(
      new Map([
        [1145360, 1],
        [620, 3],
      ]),
    );
    expect(queries).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetch).mock.calls.at(-1)?.[1]?.body).toContain(
      'where external_game_source = 1 & uid = ("1145360","620","400")',
    );
  });
});
