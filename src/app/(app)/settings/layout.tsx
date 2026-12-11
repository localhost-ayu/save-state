import { connection } from "next/server";
import { Suspense } from "react";
import { isRetroAvailable } from "@/lib/integrations/retroachievements/client";
import { SettingsTabs } from "./settings-tabs";

async function Tabs() {
  await connection();
  return <SettingsTabs retro={isRetroAvailable()} />;
}

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Ajustes</h1>
        <Suspense fallback={<SettingsTabs retro={false} />}>
          <Tabs />
        </Suspense>
      </div>
      {children}
    </div>
  );
}
