"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <div role="alert" className="mx-auto flex max-w-lg flex-col gap-4 rounded-card surface p-6 text-text">
      <span className="font-label text-xs tracking-[0.1em] text-muted uppercase">Erro ao carregar</span>
      <h1 className="font-display text-3xl font-bold">Save corrompido</h1>
      <p className="text-muted">
        Algo deu errado ao carregar esta tela. Tente de novo; se continuar, volte para a biblioteca e tente mais tarde.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={retry}>Tentar de novo</Button>
        <Link
          href="/library"
          className="inline-flex min-h-11 items-center rounded-control border border-border-strong bg-surface-solid px-4 text-sm font-medium hover:bg-surface-raised"
        >
          Voltar para a biblioteca
        </Link>
      </div>
      {digest && <p className="font-label text-[11px] text-muted">Código: {digest}</p>}
    </div>
  );
}
