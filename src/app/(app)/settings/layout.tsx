import { isRetroAvailable } from "@/lib/integrations/retroachievements/client";
import { SettingsTabs } from "./settings-tabs";

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Ajustes</h1>
        <SettingsTabs retro={isRetroAvailable()} />
      </div>
      {children}
    </div>
  );
}
