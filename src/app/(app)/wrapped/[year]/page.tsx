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
        message="Registre os jogos que você jogou este ano e seu Wrapped aparece aqui até 3 de janeiro."
        href="/library"
        cta="Abrir minha biblioteca"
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
