import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";
import { Landing } from "@/features/landing/components/landing";

export const metadata: Metadata = { title: "Entrar" };

async function LoginFormWithRedirect({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <>
      {error === "auth" && (
        <p role="alert" className="rounded-control bg-surface-raised p-3 text-sm">
          O link de acesso é inválido ou já foi usado. Peça um novo abaixo e abra o link mais recente.
        </p>
      )}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Landing
      login={
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithRedirect {...props} />
        </Suspense>
      }
    />
  );
}
