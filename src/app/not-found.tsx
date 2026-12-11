import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Não encontrado" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <span className="self-start rounded-[6px] scrim px-2 py-0.5 font-label text-xs tracking-[0.1em] text-page-muted">
        ERRO 404
      </span>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Fase não encontrada.</h1>
      <p className="text-lg text-page-muted">
        Esse link não leva a lugar nenhum. O jogo ou perfil pode ter sido removido, ou é privado.
      </p>
      <div>
        <Link
          href="/library"
          className="inline-flex h-11 items-center rounded-control bg-accent-fill px-5 font-medium text-accent-fill-contrast"
        >
          Voltar para a biblioteca
        </Link>
      </div>
    </main>
  );
}
