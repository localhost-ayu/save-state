"use client";

import { cssVarsToRule, DEFAULT_THEME, themeToCssVars } from "@/features/appearance/theme";
import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh items-center justify-center p-4 font-sans">
        <title>Save corrompido · Save State</title>
        <style>{cssVarsToRule(themeToCssVars(DEFAULT_THEME))}</style>
        <main className="flex max-w-md flex-col gap-4 rounded-card surface p-6 text-text">
          <h1 className="text-3xl font-bold">Save corrompido</h1>
          <p className="text-muted">O Save State travou ao carregar. Tente de novo em alguns instantes.</p>
          <button
            type="button"
            onClick={retry}
            className="min-h-11 self-start rounded-control bg-accent-fill px-4 text-sm font-medium text-accent-fill-contrast"
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
