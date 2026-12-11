"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithEmail, verifyEmailCode, type CodeState, type LoginState } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signInWithEmail, { status: "idle" });
  const sent = state.status === "sent";

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next ?? ""} />
        <label className="flex flex-col gap-1.5 text-sm">
          E-mail
          <Input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="send"
            required
            placeholder="voce@exemplo.com"
            defaultValue={state.email}
          />
        </label>
        <Button type="submit" disabled={pending} className="h-12 text-base sm:text-sm">
          {pending ? "Enviando…" : sent ? "Enviar de novo" : "Receber link de acesso"}
        </Button>
        {state.message && (
          <p
            role="status"
            key={state.message}
            className={
              sent
                ? "flex animate-land items-center gap-2 rounded-control bg-surface-raised p-3 text-sm text-text"
                : "text-sm font-medium text-text"
            }
          >
            {sent && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
                className="size-5 shrink-0 text-accent-text"
              >
                <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
              </svg>
            )}
            {state.message}
          </p>
        )}
      </form>
      {sent && state.email && <CodeForm key={state.email} email={state.email} next={next} />}
    </div>
  );
}

function CodeForm({ email, next }: { email: string; next?: string }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(verifyEmailCode, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="flex flex-col gap-1.5 text-sm">
        Código do e-mail
        <Input
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          enterKeyHint="go"
          required
          aria-invalid={state.message ? true : undefined}
          aria-describedby={state.message ? "code-error" : undefined}
          className="font-mono tracking-[0.3em]"
        />
      </label>
      <Button type="submit" variant="secondary" disabled={pending} className="h-12 text-base sm:text-sm">
        {pending ? "Entrando…" : "Entrar com o código"}
      </Button>
      {state.message && (
        <p id="code-error" role="alert" className="text-sm font-medium text-text">
          {state.message}
        </p>
      )}
    </form>
  );
}
