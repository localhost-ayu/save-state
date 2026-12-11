import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { ThemeBackdrop, ThemeStyle } from "@/features/appearance/components/theme-style";
import { cursorSchema } from "@/features/library/pagination";
import { ReviewCard } from "@/features/profile/components/review-card";
import { getPublicReviewsPage, getVisibleProfile } from "@/features/profile/queries";

export async function generateMetadata({ params }: PageProps<"/u/[username]/reviews">): Promise<Metadata> {
  const { username } = await params;
  const data = await getVisibleProfile(username);
  const profile = data?.profile;
  return {
    title: `Reviews de @${profile?.username ?? username}`,
    description: profile && `Reviews de jogos de ${profile.display_name ?? profile.username} no Save State.`,
    robots: profile?.is_public ? undefined : { index: false },
  };
}

async function Reviews({ params, searchParams }: PageProps<"/u/[username]/reviews">) {
  const [{ username }, query] = await Promise.all([params, searchParams]);
  const cursor = cursorSchema.safeParse(query.cursor).data;
  const data = await getPublicReviewsPage(username, cursor);
  if (!data) notFound();

  const { profile, reviews, nextCursor } = data;
  const name = profile.display_name ?? profile.username;
  const href = `/u/${profile.username}/reviews` as const;

  return (
    <>
      <ThemeStyle theme={profile.theme} />
      <ThemeBackdrop theme={profile.theme} />
      <header className="flex flex-col gap-2 rounded-card surface p-5 text-text">
        <Link
          href={`/u/${profile.username}`}
          className="-my-2 inline-flex min-h-11 items-center gap-1 self-start font-label text-[13px] text-muted hover:text-text"
        >
          <span aria-hidden="true">←</span> Voltar ao perfil
        </Link>
        <h1 className="font-display text-3xl leading-tight font-bold break-words">Reviews de {name}</h1>
      </header>
      {reviews.length === 0 ? (
        <p className="rounded-card surface p-5 text-text">
          {cursor ? "Não há mais reviews por aqui." : `${name} ainda não publicou nenhuma review.`}
        </p>
      ) : (
        reviews.map((review) => (
          <ReviewCard
            key={review.entry.id}
            review={review}
            heading="h2"
            className="rounded-card surface p-5 text-text"
          />
        ))
      )}
      {(cursor || nextCursor) && (
        <nav aria-label="Páginas de reviews" className="flex flex-wrap gap-3">
          {cursor && (
            <Link href={href} className={buttonClass("secondary")}>
              <span aria-hidden="true">←</span> Mais recentes
            </Link>
          )}
          {nextCursor && (
            <Link
              href={`${href}?cursor=${encodeURIComponent(nextCursor)}`}
              className={buttonClass("secondary", "ml-auto")}
            >
              Mais antigas <span aria-hidden="true">→</span>
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function PublicReviewsPage(props: PageProps<"/u/[username]/reviews">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-[max(1rem,env(safe-area-inset-left))] pt-[max(1.5rem,env(safe-area-inset-top))] pb-6">
      <Suspense fallback={<p className="self-start rounded-control scrim px-3 py-2 text-page">Carregando…</p>}>
        <Reviews {...props} />
      </Suspense>
    </main>
  );
}
