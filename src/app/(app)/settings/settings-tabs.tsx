"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/settings/profile", label: "Perfil" },
  { href: "/settings/appearance", label: "Aparência" },
  { href: "/settings/motion", label: "Movimento" },
  { href: "/settings/import", label: "Importar" },
  { href: "/settings/retroachievements", label: "Retro" },
] as const;

function Tabs({ pathname, retro }: { pathname: string | null; retro: boolean }) {
  const tabs = retro ? TABS : TABS.filter((tab) => tab.href !== "/settings/retroachievements");
  const current = tabs.findIndex((tab) => tab.href === pathname);
  return (
    <nav aria-label="Ajustes" className="flex max-w-full gap-1 overflow-x-auto rounded-control surface p-1 text-text">
      {tabs.map((tab, index) => {
        const active = index === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            transitionTypes={current === -1 || active ? undefined : [index > current ? "nav-forward" : "nav-back"]}
            className={cn(
              "relative flex min-h-11 shrink-0 press items-center rounded-control px-4 text-sm transition",
              active ? "font-semibold text-accent-fill-contrast" : "text-muted hover:bg-surface-raised hover:text-text",
            )}
          >
            {active && (
              <ViewTransition name="settings-pill" share="pill" default="none">
                <span aria-hidden="true" className="absolute inset-0 rounded-control bg-accent-fill" />
              </ViewTransition>
            )}
            <span className="relative">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function LiveTabs({ retro }: { retro: boolean }) {
  return <Tabs pathname={usePathname()} retro={retro} />;
}

export function SettingsTabs({ retro }: { retro: boolean }) {
  return (
    <Suspense fallback={<Tabs pathname={null} retro={retro} />}>
      <LiveTabs retro={retro} />
    </Suspense>
  );
}
