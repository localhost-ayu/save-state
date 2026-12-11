"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { safeRedirect } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string; email?: string };
export type CodeState = { message?: string };

const loginSchema = z.object({
  email: z.email("E-mail inválido"),
  next: z.string().startsWith("/").default("/library"),
});

export async function signInWithEmail(_: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const callback = new URL("/auth/callback", publicEnv.NEXT_PUBLIC_SITE_URL);
  callback.searchParams.set("next", parsed.data.next);

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: callback.toString() },
  });
  if (error) return { status: "error", message: error.message, email: parsed.data.email };

  return {
    status: "sent",
    message: `Enviamos um link e um código de acesso para ${parsed.data.email}.`,
    email: parsed.data.email,
  };
}

const codeSchema = z.object({
  email: z.email("E-mail inválido"),
  token: z
    .string()
    .trim()
    .regex(/^\d{6,10}$/, "Digite o código de números do e-mail."),
});

export async function verifyEmailCode(_: CodeState, formData: FormData): Promise<CodeState> {
  const parsed = codeSchema.safeParse({ email: formData.get("email"), token: formData.get("token") });
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ ...parsed.data, type: "email" });
  if (error) return { message: "Código inválido ou expirado. Confira o último e-mail ou peça um novo." };

  const next = formData.get("next");
  const target = safeRedirect(typeof next === "string" ? next : null, publicEnv.NEXT_PUBLIC_SITE_URL);
  redirect((target.pathname + target.search) as Route);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
