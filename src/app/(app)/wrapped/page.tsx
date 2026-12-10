import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { availableWrappedYear } from "@/features/wrapped/lib";

async function RedirectToYear(): Promise<never> {
  await connection();
  const year = availableWrappedYear();
  if (year === null) notFound();
  redirect(`/wrapped/${year}`);
}

export default function WrappedIndexPage() {
  return (
    <Suspense fallback={<p className="text-muted">Carregando…</p>}>
      <RedirectToYear />
    </Suspense>
  );
}
