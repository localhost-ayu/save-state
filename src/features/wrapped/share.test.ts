import { afterEach, describe, expect, it, vi } from "vitest";
import { contrastRatio } from "@/features/appearance/color";
import { parseTheme } from "@/features/appearance/theme";
import { mediaUrl } from "@/lib/media";
import { coverSource, fetchImageDataUrl, fontCssUrl, fontFileUrl, imageType, shareColors, shareFonts } from "./share";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);

describe("imageType", () => {
  it("detects the formats the renderer can draw", () => {
    expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe("image/png");
    expect(imageType(JPEG)).toBe("image/jpeg");
    expect(imageType(new TextEncoder().encode("GIF89a"))).toBe("image/gif");
    expect(imageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
  });

  it("rejects anything else", () => {
    expect(imageType(new TextEncoder().encode("<html>not found</html>"))).toBeNull();
    expect(imageType(new Uint8Array())).toBeNull();
  });
});

describe("fetchImageDataUrl", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("only fetches igdb and own storage covers", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(fetchImageDataUrl("http://10.0.0.5/cover.jpg")).resolves.toBeNull();
    await expect(fetchImageDataUrl(mediaUrl("../../../rest/v1/profiles"))).resolves.toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("skips covers over the size limit", async () => {
    const big = new Response(JPEG, { headers: { "content-length": String(11 * 1024 * 1024) } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(big));
    await expect(fetchImageDataUrl("https://images.igdb.com/big.jpg")).resolves.toBeNull();
  });

  it("returns a data URL for a valid cover", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JPEG)));
    await expect(fetchImageDataUrl("https://images.igdb.com/cover.jpg")).resolves.toBe(
      `data:image/jpeg;base64,${Buffer.from(JPEG).toString("base64")}`,
    );
  });

  it("falls back to null when the cover is missing, broken or slow", async () => {
    await expect(fetchImageDataUrl(null)).resolves.toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 404 })));
    await expect(fetchImageDataUrl("https://images.igdb.com/404.jpg")).resolves.toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html></html>")));
    await expect(fetchImageDataUrl("https://x/page.jpg")).resolves.toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    await expect(fetchImageDataUrl("https://x/slow.jpg")).resolves.toBeNull();
  });
});

describe("coverSource", () => {
  it("prefers the custom cover from storage", () => {
    expect(coverSource({ coverUrl: "https://igdb/c.jpg", customCoverPath: "u/covers/a.webp" })).toBe(
      "http://127.0.0.1:54321/storage/v1/object/public/media/u/covers/a.webp",
    );
    expect(coverSource({ coverUrl: "https://igdb/c.jpg", customCoverPath: null })).toBe("https://igdb/c.jpg");
  });
});

describe("fonts", () => {
  it("maps the theme font to Google Fonts families", () => {
    expect(shareFonts("editorial")).toMatchObject({
      heading: { family: "Instrument Serif", weight: 400 },
      body: { family: "Inter" },
      label: { family: "JetBrains Mono" },
    });
    expect(fontCssUrl({ family: "Space Grotesk", weight: 700 })).toBe(
      "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700",
    );
  });

  it("extracts the TrueType file from the stylesheet", () => {
    const css = "@font-face { src: url(https://fonts.gstatic.com/s/a.ttf) format('truetype'); }";
    expect(fontFileUrl(css)).toBe("https://fonts.gstatic.com/s/a.ttf");
    expect(fontFileUrl("src: url(https://fonts.gstatic.com/s/a.woff2) format('woff2')")).toBeNull();
  });
});

describe("shareColors", () => {
  it("keeps the accent readable on the theme background", () => {
    for (const theme of [
      parseTheme({}),
      parseTheme({ accent: "#FFD84D", background: { color: "#F4F1EA" }, surface: { color: "#FFFFFF" } }),
      parseTheme({ accent: "#1B1E3A", background: { color: "#0E1020" } }),
    ]) {
      const colors = shareColors(theme);
      expect(colors.background).toBe(theme.background.color);
      expect(contrastRatio(colors.accent, colors.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(colors.text, colors.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
