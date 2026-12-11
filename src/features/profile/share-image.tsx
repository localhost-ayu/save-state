import { DEFAULT_THEME } from "@/features/appearance/theme";
import { fetchImageDataUrl, OG_SIZE, shareColors, type ShareColors } from "@/features/wrapped/share";
import { Brand, heading, imageFonts, label, renderImage } from "@/features/wrapped/share-image";
import { mediaUrl } from "@/lib/media";
import type { PublicProfile } from "./queries";

type Images = { avatar: string | null; banner: string | null };

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function ProfileCard({ data, images, colors }: { data: PublicProfile; images: Images; colors: ShareColors }) {
  const { profile, stats, year } = data;
  const name = profile.display_name ?? profile.username;
  const numbers = [
    { value: numberFormat.format(stats.hoursYear), label: `HORAS EM ${year}` },
    { value: String(stats.finished), label: `FINALIZADOS EM ${year}` },
    { value: String(stats.platinums), label: "PLATINAS" },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: colors.background,
        color: colors.text,
        fontFamily: "body",
      }}
    >
      {images.banner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={images.banner} alt="" width={1200} height={250} style={{ objectFit: "cover" }} />
      ) : (
        <div style={{ width: "100%", height: 250, background: colors.accent }} />
      )}
      <div style={{ flex: 1, display: "flex", gap: 40, padding: "0 64px 56px" }}>
        <div
          style={{
            width: 200,
            height: 200,
            marginTop: -100,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 100,
            border: `8px solid ${colors.background}`,
            background: colors.surface,
            color: colors.surfaceText,
            overflow: "hidden",
            ...heading(88),
          }}
        >
          {images.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={images.avatar} alt="" width={184} height={184} style={{ objectFit: "cover" }} />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </div>
        <div
          style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", paddingTop: 28 }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ ...heading(64), letterSpacing: -2, display: "block", lineClamp: 1 }}>{name}</div>
            <div style={label(22, colors.muted)}>{`@${profile.username}`}</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 40 }}>
              {numbers.map((number) => (
                <div key={number.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ ...heading(44), color: colors.accent }}>{number.value}</div>
                  <div style={label(14, colors.muted)}>{number.label}</div>
                </div>
              ))}
            </div>
            <Brand size={18} colors={colors} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Generic({ colors }: { colors: ShareColors }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        padding: 64,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: colors.background,
        color: colors.text,
        fontFamily: "body",
      }}
    >
      <Brand size={22} colors={colors} />
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ ...heading(112, 0.92), letterSpacing: -4 }}>Save State</div>
        <div style={{ fontSize: 34, color: colors.muted }}>Diário pessoal de jogos.</div>
      </div>
    </div>
  );
}

export async function profileImage(data: PublicProfile | null) {
  const theme = data?.profile.theme ?? DEFAULT_THEME;
  const colors = shareColors(theme);
  const fonts = await imageFonts(theme.font);
  if (!data) return renderImage(<Generic colors={colors} />, { ...OG_SIZE, fonts });

  const { avatar_path, banner_path } = data.profile;
  const [avatar, banner] = await Promise.all([
    fetchImageDataUrl(avatar_path && mediaUrl(avatar_path)),
    fetchImageDataUrl(banner_path && mediaUrl(banner_path)),
  ]);
  const render = (images: Images) =>
    renderImage(<ProfileCard data={data} images={images} colors={colors} />, { ...OG_SIZE, fonts });

  try {
    return await render({ avatar, banner });
  } catch {
    return render({ avatar: null, banner: null });
  }
}
