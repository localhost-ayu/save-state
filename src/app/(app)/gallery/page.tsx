import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GalleryFilters } from "@/features/screenshots/components/gallery-filters";
import { GalleryGrid } from "@/features/screenshots/components/gallery-grid";
import { getGalleryFacets, getGalleryPage } from "@/features/screenshots/queries";
import { parseGalleryFilters } from "@/features/screenshots/schemas";
import { requireUser } from "@/lib/auth";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Galeria" };

async function Gallery({ searchParams }: PageProps<"/gallery">) {
  const user = await requireUser();
  const filters = parseGalleryFilters(await searchParams);
  const owner = { userId: user.id, publicOnly: false };
  const [page, facets] = await Promise.all([getGalleryPage(owner, filters), getGalleryFacets(owner)]);

  if (facets.total === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-card scrim px-4 py-10 text-center text-page">
        <p>Nenhuma screenshot ainda. Envie as suas na página de cada jogo.</p>
        <Link href="/library" className="font-semibold underline underline-offset-4">
          Ir para a biblioteca
        </Link>
      </div>
    );
  }

  return (
    <>
      <GalleryFilters action="/gallery" facets={facets} filters={filters} />
      <GalleryGrid key={`${filters.entryId}-${filters.year}`} page={page} filters={filters} />
    </>
  );
}

export default function GalleryPage(props: PageProps<"/gallery">) {
  return (
    <Page>
      <div className="flex flex-col gap-5">
        <h1 className="font-display text-3xl font-bold">Galeria</h1>
        <Suspense fallback={<p className="self-start rounded-control scrim px-3 py-2 text-page">Carregando…</p>}>
          <Gallery {...props} />
        </Suspense>
      </div>
    </Page>
  );
}
