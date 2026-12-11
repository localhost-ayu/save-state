import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RetroSettings } from "@/features/retro/components/retro-settings";
import { getMatchableEntries, getRetroAccount } from "@/features/retro/queries";
import { isRetroAvailable } from "@/lib/integrations/retroachievements/client";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "RetroAchievements" };

async function RetroLoader() {
  const [account, { entries }] = await Promise.all([getRetroAccount(), getMatchableEntries()]);
  return <RetroSettings username={account?.username ?? null} entries={entries} />;
}

export default function RetroSettingsPage() {
  if (!isRetroAvailable()) notFound();
  return (
    <Page>
      <Suspense fallback={<p className="self-start rounded-control scrim px-3 py-2 text-page">Carregando…</p>}>
        <RetroLoader />
      </Suspense>
    </Page>
  );
}
