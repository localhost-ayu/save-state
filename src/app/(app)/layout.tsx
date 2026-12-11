import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BottomNav, DesktopNav, MobileSectionTitle } from "@/components/app-nav";
import { ThemeBackdrop, ThemeStyle } from "@/features/appearance/components/theme-style";
import { getMyTheme } from "@/features/appearance/queries";
import { ProfileMenu } from "@/features/profile/components/profile-menu";
import { getMyProfileSummary } from "@/features/profile/queries";
import { availableWrappedYear } from "@/features/wrapped/lib";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function UserTheme() {
  const theme = await getMyTheme();
  return (
    <>
      <ThemeStyle theme={theme} />
      <ThemeBackdrop theme={theme} />
    </>
  );
}

async function UserMenu() {
  const profile = await getMyProfileSummary();
  if (!profile) return null;
  return (
    <ProfileMenu username={profile.username} displayName={profile.display_name} avatarPath={profile.avatar_path} />
  );
}

async function Nav({ placement }: { placement: "desktop" | "bottom" }) {
  await connection();
  const wrappedYear = availableWrappedYear();
  return placement === "desktop" ? <DesktopNav wrappedYear={wrappedYear} /> : <BottomNav wrappedYear={wrappedYear} />;
}

function SaveIcon() {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className="size-7">
      <path d="M5 3h14l4 4v18H5z" fill="var(--accent)" />
      <path d="M9 3v6h8V3" fill="none" stroke="var(--accent-contrast)" strokeWidth="2" />
      <rect x="9" y="15" width="10" height="6" rx="1" fill="var(--accent-contrast)" />
    </svg>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <UserTheme />
      </Suspense>
      <header
        style={{ viewTransitionName: "site-header" }}
        className="surface-layer sticky top-0 z-40 scroll-shadow border-x-0 border-t-0 pt-[env(safe-area-inset-top)] text-text"
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:h-16 sm:gap-6">
          <Link
            href="/library"
            aria-label="Save State, ir para a biblioteca"
            className="flex min-h-11 shrink-0 press items-center gap-2.5 transition"
          >
            <SaveIcon />
            <span className="hidden font-display text-lg font-bold whitespace-nowrap lg:inline">Save State</span>
          </Link>
          <MobileSectionTitle />
          <Suspense fallback={<DesktopNav />}>
            <Nav placement="desktop" />
          </Suspense>
          <Suspense fallback={<span aria-hidden="true" className="size-11 rounded-pill bg-surface-raised" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-[max(1rem,env(safe-area-inset-left))] py-6 sm:py-8">
        {children}
      </main>
      <Suspense fallback={<BottomNav />}>
        <Nav placement="bottom" />
      </Suspense>
    </div>
  );
}
