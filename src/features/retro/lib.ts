import type { RawRetroGame } from "@/lib/integrations/retroachievements/client";
import type { TablesInsert } from "@/types/database";

export const RETRO_MEDIA_URL = "https://media.retroachievements.org";

export type RetroAward = NonNullable<RawRetroGame["HighestAwardKind"]>;

export type RetroProgressRow = Omit<TablesInsert<"retro_progress">, "user_id" | "library_entry_id"> & {
  award: RetroAward | null;
};

export type MatchEntry = { id: string; title: string; platform: string | null; platforms: string[] };

export type MatchSuggestion = { entry: MatchEntry; exact: boolean };

type MatchGame = Pick<RetroProgressRow, "title" | "console_id" | "console_name">;

// RA console ids (rcheevos rc_consoles.h) to the IGDB names and abbreviations stored in games.platforms.
const CONSOLE_ALIASES: Record<number, string[]> = {
  1: ["Sega Mega Drive/Genesis", "Genesis/Megadrive", "Mega Drive", "Genesis"],
  2: ["Nintendo 64", "N64"],
  3: ["Super Nintendo Entertainment System", "SNES", "Super Famicom", "Super Nintendo"],
  4: ["Game Boy", "GB"],
  5: ["Game Boy Advance", "GBA"],
  6: ["Game Boy Color", "GBC"],
  7: ["Nintendo Entertainment System", "NES", "Famicom"],
  8: ["TurboGrafx-16/PC Engine", "TG16", "PC Engine", "TurboGrafx-16"],
  9: ["Sega CD", "SegaCD", "Mega-CD"],
  10: ["Sega 32X", "Sega32", "32X"],
  11: ["Sega Master System/Mark III", "SMS", "Master System"],
  12: ["PlayStation", "PS1", "PSX", "PS One"],
  13: ["Atari Lynx", "Lynx"],
  14: ["Neo Geo Pocket", "NGP", "Neo Geo Pocket Color", "NGPC"],
  15: ["Sega Game Gear", "Game Gear", "GG"],
  16: ["Nintendo GameCube", "NGC", "GameCube", "GCN"],
  17: ["Atari Jaguar", "Jaguar"],
  18: ["Nintendo DS", "NDS", "DS"],
  19: ["Wii"],
  20: ["Wii U", "WiiU"],
  21: ["PlayStation 2", "PS2"],
  22: ["Xbox", "XBOX"],
  23: ["Odyssey 2 / Videopac G7000", "Odyssey 2"],
  24: ["Pokémon mini"],
  25: ["Atari 2600", "Atari2600"],
  26: ["DOS", "PC DOS", "MS-DOS"],
  27: ["Arcade"],
  28: ["Virtual Boy", "VB"],
  29: ["MSX", "MSX2"],
  30: ["Commodore C64/128/MAX", "C64", "Commodore 64"],
  33: ["SG-1000"],
  35: ["Amiga"],
  37: ["Amstrad CPC", "CPC"],
  38: ["Apple II", "AppleII"],
  39: ["Sega Saturn", "Saturn"],
  40: ["Dreamcast", "DC"],
  41: ["PlayStation Portable", "PSP"],
  43: ["3DO Interactive Multiplayer", "3DO"],
  44: ["ColecoVision"],
  45: ["Intellivision"],
  46: ["Vectrex"],
  49: ["PC-FX"],
  50: ["Atari 5200"],
  51: ["Atari 7800"],
  52: ["Sharp X68000", "X68000"],
  53: ["WonderSwan", "WonderSwan Color", "WS", "WSC"],
  56: ["Neo Geo CD"],
  59: ["ZX Spectrum", "ZXS"],
  61: ["N-Gage"],
  62: ["Nintendo 3DS", "3DS"],
  76: ["TurboGrafx-16/PC Engine CD", "PC Engine CD", "TurboGrafx-CD"],
  77: ["Atari Jaguar CD"],
  78: ["Nintendo DSi", "DSi"],
  81: ["Family Computer Disk System", "FDS", "Famicom Disk System"],
  82: ["PlayStation 3", "PS3"],
};

function simplify(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function key(value: string) {
  return simplify(value).replace(/[^\p{L}\p{N}]/gu, "");
}

export function titleKey(title: string) {
  return key(
    simplify(title)
      .replace(/^(the|a|an)\s+/, "")
      .replace(/,\s*(the|a|an)(?=\s*(?:[:\-–]|$))/g, ""),
  );
}

export function consoleKeys(consoleId: number, consoleName: string) {
  return new Set([consoleName, ...consoleName.split("/"), ...(CONSOLE_ALIASES[consoleId] ?? [])].map(key));
}

export function toProgressRow(game: RawRetroGame, syncedAt: string): RetroProgressRow {
  return {
    ra_game_id: game.GameID,
    title: game.Title,
    console_id: game.ConsoleID,
    console_name: game.ConsoleName,
    icon_url: game.ImageIcon ? `${RETRO_MEDIA_URL}${game.ImageIcon}` : null,
    earned: game.NumAwarded ?? 0,
    earned_hardcore: game.NumAwardedHardcore ?? 0,
    total: game.MaxPossible ?? 0,
    award: game.HighestAwardKind ?? null,
    awarded_at: game.HighestAwardDate ?? null,
    last_unlock_at: game.MostRecentAwardedDate ?? null,
    synced_at: syncedAt,
  };
}

export function suggestMatches<T extends MatchGame>(games: T[], entries: MatchEntry[]) {
  const byTitle = Map.groupBy(entries, (entry) => titleKey(entry.title));
  return games.map((game) => {
    const consoles = consoleKeys(game.console_id, game.console_name);
    const suggestions: MatchSuggestion[] = (byTitle.get(titleKey(game.title)) ?? [])
      .map((entry) => ({
        entry,
        exact: entry.platform ? consoles.has(key(entry.platform)) : entry.platforms.some((p) => consoles.has(key(p))),
      }))
      .sort((a, b) => Number(b.exact) - Number(a.exact));
    return { game, suggestions };
  });
}
