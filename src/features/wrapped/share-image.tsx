import { ImageResponse } from "next/og";
import type { CSSProperties, ReactElement } from "react";
import type { FontOption } from "@/features/appearance/theme";
import type { WrappedGame } from "./lib";
import type { WrappedPage } from "./queries";
import {
  coverSource,
  fetchImageDataUrl,
  loadFont,
  OG_SIZE,
  shareColors,
  shareFonts,
  STORY_SIZE,
  type ShareColors,
} from "./share";

export type ShareFormat = "story" | "og";

type Cover = { game: WrappedGame; src: string | null };
type ImageProps = { data: WrappedPage; covers: Cover[]; colors: ShareColors };

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export const label = (size: number, color: string): CSSProperties => ({
  fontFamily: "label",
  fontSize: size,
  lineHeight: 1,
  letterSpacing: size * 0.12,
  color,
});

export const heading = (size: number, lineHeight = 1): CSSProperties => ({
  fontFamily: "heading",
  fontSize: size,
  lineHeight,
  fontWeight: 700,
});

function SaveIcon({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6">
      <path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M8 3v5h7V3M7 21v-7h10v7" />
    </svg>
  );
}

export function Brand({ size, colors }: { size: number; colors: ShareColors }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.55, ...label(size, colors.text) }}>
      <SaveIcon size={size * 1.7} color={colors.text} />
      SAVE STATE
    </div>
  );
}

function CoverTile({
  cover,
  width,
  colors,
  withTitle = false,
}: {
  cover: Cover;
  width: number;
  colors: ShareColors;
  withTitle?: boolean;
}) {
  const height = Math.round((width * 4) / 3);
  const borderRadius = colors.radius * (width > 150 ? 1 : 0.6);
  if (cover.src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={cover.src} alt="" width={width} height={height} style={{ borderRadius, objectFit: "cover" }} />;
  }
  return (
    <div
      style={{
        width,
        height,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: withTitle ? "flex-start" : "center",
        justifyContent: withTitle ? "space-between" : "center",
        padding: width * 0.08,
        borderRadius,
        border: `${width > 150 ? 3 : 2}px dashed ${colors.border}`,
        background: colors.surface,
      }}
    >
      <SaveIcon size={Math.min(width * 0.36, 64)} color={colors.surfaceMuted} />
      {withTitle && (
        <div
          style={{
            fontFamily: "body",
            fontSize: width * 0.1,
            lineHeight: 1.15,
            color: colors.surfaceText,
            display: "block",
            lineClamp: 3,
          }}
        >
          {cover.game.title}
        </div>
      )}
    </div>
  );
}

function Story({ data, covers, colors }: ImageProps) {
  const { profile, wrapped } = data;
  const [first, ...rest] = covers;
  const name = profile.displayName ? `${profile.displayName} · @${profile.username}` : `@${profile.username}`;
  const stats = [
    { value: numberFormat.format(wrapped.hours), label: "HORAS" },
    { value: String(wrapped.counts.finished), label: "FINALIZADOS" },
    { value: String(wrapped.counts.platinums), label: "PLATINAS" },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        padding: 88,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: colors.background,
        color: colors.text,
        fontFamily: "body",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Brand size={28} colors={colors} />
        <div style={label(28, colors.muted)}>{`MEMORY CARD ${wrapped.year}`}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ ...heading(210, 0.9), letterSpacing: -8 }}>Wrapped</div>
        <div style={{ ...heading(210, 0.9), letterSpacing: -8, color: colors.accent }}>{String(wrapped.year)}</div>
        <div style={{ fontSize: 40, lineHeight: 1.1, marginTop: 36, color: colors.muted }}>{name}</div>
      </div>

      {first && (
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={label(26, colors.muted)}>MEU TOP 5</div>
          <div style={{ display: "flex", gap: 32 }}>
            <div style={{ width: 340, display: "flex", flexDirection: "column", gap: 20 }}>
              <CoverTile cover={first} width={340} colors={colors} />
              <div style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
                <div style={{ ...heading(40), color: colors.accent }}>#1</div>
                <div style={{ flex: 1, fontSize: 32, lineHeight: 1.15, display: "block", lineClamp: 2 }}>
                  {first.game.title}
                </div>
              </div>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
              {rest.map((cover, index) => (
                <div key={cover.game.id} style={{ display: "flex", alignItems: "center", gap: 24 }}>
                  <CoverTile cover={cover} width={81} colors={colors} />
                  <div style={{ ...heading(34), width: 56, color: colors.accent }}>{`#${index + 2}`}</div>
                  <div style={{ flex: 1, fontSize: 32, lineHeight: 1.15, display: "block", lineClamp: 2 }}>
                    {cover.game.title}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 24 }}>
        {stats.map((stat) => (
          <div
            key={stat.label}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: 32,
              borderRadius: colors.radius * 1.4,
              border: `2px solid ${colors.border}`,
              background: colors.surface,
              color: colors.surfaceText,
            }}
          >
            <div style={heading(76)}>{stat.value}</div>
            <div style={label(22, colors.surfaceMuted)}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: colors.muted }}>
        <div>Meu ano de jogos, salvo.</div>
        <div>Save State</div>
      </div>
    </div>
  );
}

function Og({ data, covers, colors }: ImageProps) {
  const { profile, wrapped } = data;
  const stats = [
    { value: numberFormat.format(wrapped.hours), label: "HORAS" },
    { value: String(wrapped.counts.finished), label: "FINALIZADOS" },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        padding: 64,
        display: "flex",
        gap: 48,
        background: colors.background,
        color: colors.text,
        fontFamily: "body",
      }}
    >
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <Brand size={20} colors={colors} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ ...heading(104, 0.92), letterSpacing: -4 }}>Wrapped</div>
          <div style={{ ...heading(104, 0.92), letterSpacing: -4, color: colors.accent }}>{String(wrapped.year)}</div>
          <div
            style={{ fontSize: 26, lineHeight: 1.1, marginTop: 20, color: colors.muted }}
          >{`@${profile.username}`}</div>
        </div>
        <div style={{ display: "flex", gap: 40 }}>
          {stats.map((stat) => (
            <div key={stat.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={heading(48)}>{stat.value}</div>
              <div style={label(15, colors.muted)}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {covers.length > 0 && (
        <div style={{ width: 560, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
          <div style={label(15, colors.muted)}>TOP 5</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
            {covers.map((cover, index) => (
              <div key={cover.game.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <CoverTile cover={cover} width={index === 0 ? 160 : 88} colors={colors} withTitle={index === 0} />
                <div style={{ ...heading(20), color: colors.accent }}>{`#${index + 1}`}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export async function imageFonts(font: FontOption) {
  const { heading, body, label } = shareFonts(font);
  const named = [
    { name: "heading", font: heading },
    { name: "body", font: body },
    { name: "label", font: label },
  ];
  const loaded = await Promise.all(named.map(({ font }) => loadFont(font)));
  return named.flatMap(({ name, font }, index) => {
    const data = loaded[index];
    return data ? [{ name, data, weight: font.weight, style: "normal" as const }] : [];
  });
}

type ImageOptions = ConstructorParameters<typeof ImageResponse>[1];

/** Buffers the render so a failure surfaces here, where the caller can retry without remote images. */
export async function renderImage(element: ReactElement, options: ImageOptions) {
  // An empty list disables the renderer's bundled fallback font, so a failed font download would break the image.
  const fonts = options?.fonts?.length ? options.fonts : undefined;
  const response = new ImageResponse(element, { ...options, fonts });
  return new Response(await response.arrayBuffer(), { headers: response.headers });
}

export async function wrappedImage(data: WrappedPage, format: ShareFormat) {
  const games = data.wrapped.topFive;
  const [sources, fonts] = await Promise.all([
    Promise.all(games.map((game) => fetchImageDataUrl(coverSource(game)))),
    imageFonts(data.profile.theme.font),
  ]);
  const Layout = format === "story" ? Story : Og;
  const colors = shareColors(data.profile.theme);

  const render = (covers: Cover[]) =>
    renderImage(<Layout data={data} covers={covers} colors={colors} />, {
      ...(format === "story" ? STORY_SIZE : OG_SIZE),
      fonts,
    });

  try {
    return await render(games.map((game, index) => ({ game, src: sources[index] })));
  } catch {
    // A cover the rasterizer can't decode must not take the whole image down.
    return render(games.map((game) => ({ game, src: null })));
  }
}
