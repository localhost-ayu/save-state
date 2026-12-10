import "server-only";
import { z } from "zod";
import { retroApiKey, serverEnv } from "@/lib/env.server";

const API_URL = "https://retroachievements.org/API";
const PAGE_SIZE = 500;
const MAX_PAGES = 40;

const profileSchema = z.object({ User: z.string(), ULID: z.string() });

export const AWARD_KINDS = ["beaten-softcore", "beaten-hardcore", "completed", "mastered"] as const;

const progressSchema = z.object({
  Total: z.number(),
  Results: z.array(
    z.object({
      GameID: z.number(),
      Title: z.string(),
      ImageIcon: z.string().nullish(),
      ConsoleID: z.number(),
      ConsoleName: z.string(),
      MaxPossible: z.number().nullish(),
      NumAwarded: z.number().nullish(),
      NumAwardedHardcore: z.number().nullish(),
      MostRecentAwardedDate: z.string().nullish(),
      HighestAwardKind: z.enum(AWARD_KINDS).nullish().catch(null),
      HighestAwardDate: z.string().nullish(),
    }),
  ),
});

export type RetroProfile = { username: string; ulid: string };

export type RawRetroGame = z.infer<typeof progressSchema>["Results"][number];

export function isRetroAvailable() {
  return Boolean(serverEnv().RA_API_KEY);
}

async function call(method: string, params: Record<string, string>) {
  const query = new URLSearchParams({ y: retroApiKey(), ...params });
  return fetch(`${API_URL}/${method}.php?${query}`, { cache: "no-store" });
}

function failure(method: string, response: Response) {
  return new Error(`RetroAchievements ${method} failed: ${response.status}`);
}

export async function getUserProfile(user: string): Promise<RetroProfile | null> {
  const response = await call("API_GetUserProfile", { u: user });
  if (response.status === 404) return null;
  if (!response.ok) throw failure("API_GetUserProfile", response);
  const profile = profileSchema.parse(await response.json());
  return { username: profile.User, ulid: profile.ULID };
}

export async function getCompletionProgress(user: string): Promise<RawRetroGame[]> {
  const games: RawRetroGame[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await call("API_GetUserCompletionProgress", {
      u: user,
      c: String(PAGE_SIZE),
      o: String(page * PAGE_SIZE),
    });
    if (!response.ok) throw failure("API_GetUserCompletionProgress", response);
    const { Total, Results } = progressSchema.parse(await response.json());
    games.push(...Results);
    if (Results.length < PAGE_SIZE || games.length >= Total) break;
  }
  return games;
}
