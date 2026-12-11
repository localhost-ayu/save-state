import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CsvImport } from "@/features/imports/components/csv-import";
import { SteamImport } from "@/features/imports/components/steam-import";
import { getSteamId } from "@/features/imports/queries";
import { isSteamAvailable } from "@/lib/integrations/steam/client";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Importar" };

export const maxDuration = 300;

async function SteamSection() {
  await connection();
  if (!isSteamAvailable()) return null;
  return <SteamImport steamId={await getSteamId()} />;
}

export default function ImportSettingsPage() {
  return (
    <Page>
      <div className="flex flex-col gap-6">
        <CsvImport />
        <Suspense fallback={null}>
          <SteamSection />
        </Suspense>
      </div>
    </Page>
  );
}
