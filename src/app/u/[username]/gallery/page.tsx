import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ThemeBackdrop, ThemeStyle } from "@/features/appearance/components/theme-style";
import { getPublicProfile } from "@/features/profile/queries";
import { GalleryFilters } from "@/features/screenshots/components/gallery-filters";
import { GalleryGrid } from "@/features/screenshots/components/gallery-grid";
import { getGalleryFacets, getGalleryPage } from "@/features/screenshots/queries";
import { parseGalleryFilters } from "@/features/screenshots/schemas";

export async function generateMetadata({ params }: PageProps<"/u/[username]/gallery">): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) return { title: `Galeria de @${username}`, robots: { index: false } };
  return {
    title: `Galeria de @${data.profile.username}`,
    robots: data.profile.is_public ? undefined : { index: false },
  };
}

async function PublicGallery({ params, searchParams }: PageProps<"/u/[username]/gallery">) {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) notFound();

  const { profile } = data;
  const profileHref = `/u/${profile.username}` as Route;
  const filters = parseGalleryFilters(await searchParams);
  const owner = { userId: profile.id, publicOnly: true };
  const [page, facets] = await Promise.all([getGalleryPage(owner, filters), getGalleryFacets(owner)]);

  return (
    <>
      <ThemeStyle theme={profile.theme} />
      <ThemeBackdrop theme={profile.theme} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold">Galeria de {profile.display_name ?? profile.username}</h1>
        <Link
          href={profileHref}
          className="inline-flex min-h-11 press items-center gap-1.5 rounded-control scrim px-3 text-sm text-page-muted transition hover:text-page"
        >
          <span aria-hidden="true">←</span> Perfil de @{profile.username}
        </Link>
      </div>
      {facets.total === 0 ? (
        <p className="rounded-card scrim px-4 py-10 text-center text-page">
          @{profile.username} ainda não compartilhou nenhuma screenshot.
        </p>
      ) : (
        <>
          <GalleryFilters action={`/u/${profile.username}/gallery` as Route} facets={facets} filters={filters} />
          <GalleryGrid
            key={`${filters.entryId}-${filters.year}`}
            page={page}
            filters={filters}
            publicUserId={profile.id}
          />
        </>
      )}
    </>
  );
}

export default function PublicGalleryPage(props: PageProps<"/u/[username]/gallery">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-[max(1rem,env(safe-area-inset-left))] pt-[max(1.5rem,env(safe-area-inset-top))] pb-6">
      <Suspense fallback={<p className="self-start rounded-control scrim px-3 py-2 text-page">Carregando…</p>}>
        <PublicGallery {...props} />
      </Suspense>
    </main>
  );
}
