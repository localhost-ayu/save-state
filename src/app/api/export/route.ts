import { NextResponse, type NextRequest } from "next/server";
import { buildExportJson, buildLibraryCsv, exportFilename } from "@/features/account/lib";
import { getExportRows, MEDIA_URL_TTL_SECONDS, signExportMedia } from "@/features/account/queries";
import { getCurrentUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const format = request.nextUrl.searchParams.get("format") ?? "json";
  if (format !== "json" && format !== "csv") {
    return NextResponse.json({ error: "format must be json or csv" }, { status: 400 });
  }

  const rows = await getExportRows(user.id);
  const filename = exportFilename(rows.profile.username, todayIso(), format);
  const headers = {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  };

  if (format === "csv") {
    return new NextResponse(buildLibraryCsv(rows), {
      headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" },
    });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + MEDIA_URL_TTL_SECONDS * 1000).toISOString();
  const body = buildExportJson(rows, { email: user.email }, await signExportMedia(rows), now.toISOString(), expiresAt);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}
