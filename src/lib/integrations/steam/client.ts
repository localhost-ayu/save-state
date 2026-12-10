import "server-only";
import { z } from "zod";
import { serverEnv, steamApiKey } from "@/lib/env.server";

const API_URL = "https://api.steampowered.com";
const VANITY_NOT_FOUND = 42;

const vanitySchema = z.object({
  response: z.object({ success: z.number(), steamid: z.string().optional() }),
});

const ownedGamesSchema = z.object({
  response: z.object({
    games: z
      .array(
        z.object({
          appid: z.number(),
          name: z.string().optional(),
          playtime_forever: z.number(),
          playtime_2weeks: z.number().optional(),
        }),
      )
      .optional(),
  }),
});

export type SteamGame = { appid: number; name: string; minutes: number; recentMinutes: number };

export function isSteamAvailable() {
  return Boolean(serverEnv().STEAM_WEB_API_KEY);
}

async function call<T>(method: string, params: Record<string, string>, schema: z.ZodType<T>): Promise<T> {
  const query = new URLSearchParams({ key: steamApiKey(), format: "json", ...params });
  const response = await fetch(`${API_URL}/${method}/v1/?${query}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`Steam ${method} failed: ${response.status}`);
  return schema.parse(await response.json());
}

export async function resolveVanityUrl(vanity: string): Promise<string | null> {
  const { response } = await call("ISteamUser/ResolveVanityURL", { vanityurl: vanity }, vanitySchema);
  if (response.success === VANITY_NOT_FOUND) return null;
  if (response.success !== 1 || !response.steamid) throw new Error(`Steam vanity lookup failed: ${response.success}`);
  return response.steamid;
}

export async function getOwnedGames(steamId: string): Promise<SteamGame[]> {
  const { response } = await call(
    "IPlayerService/GetOwnedGames",
    { steamid: steamId, include_appinfo: "1", include_played_free_games: "1" },
    ownedGamesSchema,
  );
  return (response.games ?? []).flatMap((game) =>
    game.name
      ? [
          {
            appid: game.appid,
            name: game.name,
            minutes: game.playtime_forever,
            recentMinutes: game.playtime_2weeks ?? 0,
          },
        ]
      : [],
  );
}
