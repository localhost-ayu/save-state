import type { Metadata, Route } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ThemeStyle } from "@/features/appearance/components/theme-style";
import { WrappedEmpty } from "@/features/wrapped/components/wrapped-empty";
import { WrappedStories } from "@/features/wrapped/components/wrapped-stories";
import { getPublicWrapped } from "@/features/wrapped/queries";

export async function generateMetadata({ params }: PageProps<"/u/[username]/wrapped/[year]">): Promise<Metadata> {
  const { username, year } = await params;
  return { title: `Retrospectiva ${year} de @${username}` };
}

async function PublicWrapped({ params }: PageProps<"/u/[username]/wrapped/[year]">) {
  const { username, year: yearParam } = await params;
  const year = Number(yearParam);
  const data = Number.isInteger(year) ? await getPublicWrapped(username, year) : null;
  if (!data) notFound();

  const { profile } = data;
  const profileHref = `/u/${profile.username}` as Route;
  const wrapped = { ...data.wrapped, played: [] };

  return (
    <>
      <ThemeStyle theme={profile.theme} />
      {wrapped.isEmpty ? (
        <WrappedEmpty
          year={year}
          message={`@${profile.username} ainda não salvou nenhum jogo em ${year}.`}
          href={profileHref}
          cta="Ver perfil"
        />
      ) : (
        <WrappedStories wrapped={wrapped} profile={profile} closeHref={profileHref} closeLabel="Voltar ao perfil" />
      )}
    </>
  );
}

export default function PublicWrappedPage(props: PageProps<"/u/[username]/wrapped/[year]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <Suspense fallback={<p className="self-start rounded-control scrim px-3 py-2 text-page">Carregando…</p>}>
        <PublicWrapped {...props} />
      </Suspense>
    </main>
  );
}
