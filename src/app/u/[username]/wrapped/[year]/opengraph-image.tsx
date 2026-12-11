import { getPublicWrapped } from "@/features/wrapped/queries";
import { OG_SIZE } from "@/features/wrapped/share";
import { wrappedImage } from "@/features/wrapped/share-image";

export const alt = "Retrospectiva do ano no Save State";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ username: string; year: string }> }) {
  const { username, year } = await params;
  const data = Number.isInteger(Number(year)) ? await getPublicWrapped(username, Number(year)) : null;
  if (!data || data.wrapped.isEmpty) return new Response("Not found", { status: 404 });
  return wrappedImage(data, "og");
}
