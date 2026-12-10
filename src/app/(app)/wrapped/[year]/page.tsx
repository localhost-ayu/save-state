import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WrappedEmpty } from "@/features/wrapped/components/wrapped-empty";
import { WrappedStories } from "@/features/wrapped/components/wrapped-stories";
import { getMyWrapped } from "@/features/wrapped/queries";

export async function generateMetadata({ params }: PageProps<"/wrapped/[year]">): Promise<Metadata> {
  const { year } = await params;
  return { title: `Retrospectiva ${year}` };
}

async function MyWrapped({ params }: PageProps<"/wrapped/[year]">) {
  const year = Number((await params).year);
  const data = Number.isInteger(year) ? await getMyWrapped(year) : null;
  if (!data) notFound();

  if (data.wrapped.isEmpty) {
    return (
      <WrappedEmpty
        year={year}
        message={`Nenhum jogo com jornada ou término em ${year} por aqui. Registre suas jornadas na biblioteca e a retrospectiva se monta sozinha.`}
        href="/library"
        cta="Ir para a biblioteca"
      />
    );
  }

  return (
    <WrappedStories
      wrapped={data.wrapped}
      profile={data.profile}
      closeHref="/library"
      closeLabel="Voltar para a biblioteca"
      owner
    />
  );
}

export default function WrappedPage(props: PageProps<"/wrapped/[year]">) {
  return (
    <Suspense fallback={<p className="text-muted">Carregando…</p>}>
      <MyWrapped {...props} />
    </Suspense>
  );
}
