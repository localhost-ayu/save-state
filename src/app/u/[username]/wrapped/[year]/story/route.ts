import { getMyWrapped, getPublicWrapped } from "@/features/wrapped/queries";
import { wrappedImage } from "@/features/wrapped/share-image";
import { getCurrentUser } from "@/lib/auth";

async function ownWrapped(username: string, year: number) {
  if (!(await getCurrentUser())) return null;
  const mine = await getMyWrapped(year);
  return mine?.profile.username === username ? mine : null;
}

export async function GET(_request: Request, { params }: RouteContext<"/u/[username]/wrapped/[year]/story">) {
  const { username, year: yearParam } = await params;
  const year = Number(yearParam);
  const data = Number.isInteger(year)
    ? ((await getPublicWrapped(username, year)) ?? (await ownWrapped(username, year)))
    : null;
  if (!data || data.wrapped.isEmpty) return new Response("Not found", { status: 404 });

  const image = await wrappedImage(data, "story");
  image.headers.set("cache-control", "private, no-store");
  return image;
}
