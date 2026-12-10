import { adjustUntil, contrastRatio, isDark } from "@/features/appearance/color";
import { themeToCssVars, type FontOption, type Theme } from "@/features/appearance/theme";
import { mediaUrl } from "@/lib/media";
import type { WrappedGame } from "./lib";

export const STORY_SIZE = { width: 1080, height: 1920 };
export const OG_SIZE = { width: 1200, height: 630 };

const COVER_TIMEOUT_MS = 3000;
const FONT_TIMEOUT_MS = 5000;

type Font = { family: string; weight: 400 | 500 | 600 | 700 };

const THEME_FONTS: Record<FontOption, { heading: Font; body: Font }> = {
  grotesk: { heading: { family: "Space Grotesk", weight: 700 }, body: { family: "Space Grotesk", weight: 500 } },
  rounded: {
    heading: { family: "Bricolage Grotesque", weight: 700 },
    body: { family: "Bricolage Grotesque", weight: 500 },
  },
  editorial: { heading: { family: "Instrument Serif", weight: 400 }, body: { family: "Inter", weight: 500 } },
  mono: { heading: { family: "JetBrains Mono", weight: 700 }, body: { family: "JetBrains Mono", weight: 500 } },
};
const LABEL_FONT: Font = { family: "JetBrains Mono", weight: 600 };

export function shareFonts(font: FontOption) {
  return { ...THEME_FONTS[font], label: LABEL_FONT };
}

/** Satori can't read CSS vars, so the image takes the concrete values the page would use. */
export function shareColors(theme: Theme) {
  const vars = themeToCssVars(theme);
  const background = theme.background.color;
  return {
    background,
    text: vars["--page-text"],
    muted: vars["--page-muted"],
    accent: adjustUntil(
      theme.accent,
      isDark(background) ? 1 : -1,
      (candidate) => contrastRatio(candidate, background) >= 4.5,
    ),
    surface: vars["--surface-solid"],
    surfaceText: vars["--text"],
    surfaceMuted: vars["--text-muted"],
    border: vars["--border-strong"],
    radius: theme.radius,
  };
}

export type ShareColors = ReturnType<typeof shareColors>;

export function coverSource(game: Pick<WrappedGame, "coverUrl" | "customCoverPath">) {
  return game.customCoverPath ? mediaUrl(game.customCoverPath) : game.coverUrl;
}

/** Sniffs the bytes instead of trusting Content-Type: the renderer throws on anything it can't decode. */
export function imageType(bytes: Uint8Array) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** The rasterizer leaves WebP blank, and custom covers are WebP. sharp ships with Next as an optional dependency. */
async function webpToPng(bytes: Uint8Array) {
  const sharp = (await import("sharp")).default;
  return new Uint8Array(await sharp(bytes).png().toBuffer());
}

const MAX_COVER_BYTES = 10 * 1024 * 1024;

function isAllowedCover(url: string) {
  const href = new URL(url).href;
  return ["https://images.igdb.com/", mediaUrl("")].some((prefix) => href.startsWith(prefix));
}

export async function fetchImageDataUrl(url: string | null) {
  if (!url) return null;
  try {
    if (!isAllowedCover(url)) return null;
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(COVER_TIMEOUT_MS) });
    if (!response.ok || Number(response.headers.get("content-length") ?? 0) > MAX_COVER_BYTES) return null;
    let bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_COVER_BYTES) return null;
    let type = imageType(bytes);
    if (type === "image/webp") {
      bytes = await webpToPng(bytes);
      type = "image/png";
    }
    return type && `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

export function fontCssUrl({ family, weight }: Font) {
  return `https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}:wght@${weight}`;
}

export function fontFileUrl(css: string) {
  return css.match(/src: url\(([^)]+)\) format\('(?:truetype|opentype)'\)/)?.[1] ?? null;
}

const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

async function fetchFont(font: Font) {
  const signal = AbortSignal.timeout(FONT_TIMEOUT_MS);
  const css = await fetch(fontCssUrl(font), { signal }).then((response) => (response.ok ? response.text() : ""));
  const url = fontFileUrl(css);
  if (!url) throw new Error(`No font file for ${font.family}`);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Font download failed for ${font.family}`);
  return response.arrayBuffer();
}

/** Resolves to null when the font can't be fetched; the image then falls back to the renderer's default font. */
export function loadFont(font: Font) {
  const key = `${font.family}:${font.weight}`;
  let pending = fontCache.get(key);
  if (!pending) {
    pending = fetchFont(font).catch(() => {
      fontCache.delete(key);
      return null;
    });
    fontCache.set(key, pending);
  }
  return pending;
}
