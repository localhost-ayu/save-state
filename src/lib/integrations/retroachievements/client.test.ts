import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import progress from "./__fixtures__/completion-progress.json";
import profile from "./__fixtures__/user-profile.json";
import { getCompletionProgress, getUserProfile, isRetroAvailable } from "./client";

function mockRetro(...bodies: { body: unknown; status?: number }[]) {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>();
  for (const { body, status = 200 } of bodies) {
    fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function page(size: number, offset: number) {
  return Array.from({ length: size }, (_, index) => ({ ...progress.Results[0], GameID: offset + index + 1 }));
}

describe("retroachievements client", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test");
    vi.stubEnv("RA_API_KEY", "key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reads the canonical username and ulid", async () => {
    const fetchMock = mockRetro({ body: profile });
    await expect(getUserProfile("maxmilyin")).resolves.toEqual({
      username: "MaxMilyin",
      ulid: "00003EMFWR7XB8SDPEHB3K56ZQ",
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://retroachievements.org/API/API_GetUserProfile.php?y=key&u=maxmilyin",
    );
  });

  it("returns null for an unknown user", async () => {
    mockRetro({ body: [], status: 404 });
    await expect(getUserProfile("nobody")).resolves.toBeNull();
  });

  it("lists completion progress", async () => {
    const fetchMock = mockRetro({ body: progress });
    const games = await getCompletionProgress("00003EMFWR7XB8SDPEHB3K56ZQ");
    expect(games).toHaveLength(5);
    expect(games[1]).toMatchObject({ GameID: 355, HighestAwardKind: "mastered", MaxPossible: 78 });
    expect(fetchMock.mock.calls[0][0]).toContain("API_GetUserCompletionProgress.php?y=key&u=");
    expect(fetchMock.mock.calls[0][0]).toContain("c=500&o=0");
  });

  it("follows pages until the total is reached", async () => {
    const fetchMock = mockRetro(
      { body: { Count: 500, Total: 501, Results: page(500, 0) } },
      { body: { Count: 1, Total: 501, Results: page(1, 500) } },
    );
    await expect(getCompletionProgress("user")).resolves.toHaveLength(501);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain("o=500");
  });

  it("treats an unknown award kind as no award", async () => {
    mockRetro({ body: { Count: 1, Total: 1, Results: [{ ...progress.Results[0], HighestAwardKind: "gold" }] } });
    const [game] = await getCompletionProgress("user");
    expect(game.HighestAwardKind).toBeNull();
  });

  it("returns an empty list for a user without games", async () => {
    mockRetro({ body: { Count: 0, Total: 0, Results: [] } });
    await expect(getCompletionProgress("user")).resolves.toEqual([]);
  });

  it("throws without leaking the key when the api fails", async () => {
    mockRetro({ body: {}, status: 500 });
    const error = await getCompletionProgress("user").catch((caught: Error) => caught);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("RetroAchievements API_GetUserCompletionProgress failed: 500");
  });

  it("is available only with the key", async () => {
    expect(isRetroAvailable()).toBe(true);
    vi.resetModules();
    vi.stubEnv("RA_API_KEY", "");
    const fresh = await import("./client");
    expect(fresh.isRetroAvailable()).toBe(false);
    await expect(fresh.getCompletionProgress("user")).rejects.toThrow("RA_API_KEY");
  });
});
