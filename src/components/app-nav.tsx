"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { cn } from "@/lib/cn";

const SECTIONS = [
  { href: "/library", label: "Biblioteca", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
  { href: "/board", label: "Kanban", icon: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z" },
  { href: "/timeline", label: "Linha do tempo", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" },
  {
    href: "/roulette",
    label: "Roleta",
    icon: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01",
  },
] as const;

const GALLERY = {
  href: "/gallery",
  label: "Galeria",
  icon: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01",
} as const;

const DESKTOP_SECTIONS = [...SECTIONS, GALLERY];

const WRAPPED = {
  href: "/wrapped",
  label: "Retrospectiva",
  icon: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z",
} as const;

type WrappedYear = number | null;

function Icon({ path, className }: { path: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

function useCurrent() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

type IsCurrent = (href: string) => boolean;

const NONE: IsCurrent = () => false;

/** Moving right along the tabs slides content forward, moving left slides it back. */
function direction(isCurrent: IsCurrent, index: number) {
  const current = DESKTOP_SECTIONS.findIndex((section) => isCurrent(section.href));
  if (current === -1 || current === index) return undefined;
  return [index > current ? "nav-forward" : "nav-back"];
}

function DesktopLinks({ isCurrent, wrappedYear }: { isCurrent: IsCurrent; wrappedYear?: WrappedYear }) {
  return (
    <nav aria-label="Principal" className="hidden flex-1 gap-1 sm:flex">
      {DESKTOP_SECTIONS.map((section, index) => {
        const current = isCurrent(section.href);
        return (
          <Link
            key={section.href}
            href={section.href as Route}
            transitionTypes={direction(isCurrent, index)}
            aria-current={current ? "page" : undefined}
            className={cn(
              "relative flex h-11 press items-center gap-2 rounded-control px-3 text-sm whitespace-nowrap transition hover:bg-surface-raised",
              current ? "font-semibold text-text" : "text-muted hover:text-text",
            )}
          >
            <Icon path={section.icon} className="size-[18px]" />
            <span className={section.href === GALLERY.href ? "sr-only lg:not-sr-only" : "sr-only md:not-sr-only"}>
              {section.label}
            </span>
            {current && (
              <ViewTransition name="nav-underline" share="pill" default="none">
                <span aria-hidden="true" className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-accent" />
              </ViewTransition>
            )}
          </Link>
        );
      })}
      {wrappedYear && (
        <Link
          href={WRAPPED.href}
          aria-current={isCurrent(WRAPPED.href) ? "page" : undefined}
          className="flex h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold whitespace-nowrap text-accent-text hover:bg-surface-raised"
        >
          <Icon path={WRAPPED.icon} className="size-[18px]" />
          <span className="sr-only lg:not-sr-only">
            {WRAPPED.label} {wrappedYear}
          </span>
        </Link>
      )}
    </nav>
  );
}

function SectionTitle({ isCurrent }: { isCurrent: IsCurrent }) {
  const section = DESKTOP_SECTIONS.find((item) => isCurrent(item.href));
  return <span className="flex-1 font-display text-lg font-bold sm:hidden">{section?.label ?? "Save State"}</span>;
}

function BottomLinks({ isCurrent, wrappedYear }: { isCurrent: IsCurrent; wrappedYear?: WrappedYear }) {
  return (
    <nav
      aria-label="Principal"
      data-bottom-nav=""
      style={{ viewTransitionName: "bottom-nav" }}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 grid border-x-0 border-b-0 surface px-1 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-text sm:hidden",
        wrappedYear ? "grid-cols-5" : "grid-cols-4",
      )}
    >
      {SECTIONS.map((section, index) => {
        const current = isCurrent(section.href);
        return (
          <Link
            key={section.href}
            href={section.href as Route}
            transitionTypes={direction(isCurrent, index)}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-h-13 press flex-col items-center justify-center gap-1 text-[11px] transition",
              current ? "font-semibold text-text" : "text-muted",
            )}
          >
            <span className="relative flex h-7 w-13 items-center justify-center">
              {current && (
                <ViewTransition name="nav-pill" share="pill" default="none">
                  <span aria-hidden="true" className="absolute inset-0 rounded-pill bg-accent-fill" />
                </ViewTransition>
              )}
              <Icon path={section.icon} className={cn("relative size-5", current && "text-accent-fill-contrast")} />
            </span>
            {section.label}
          </Link>
        );
      })}
      {wrappedYear && (
        <Link
          href={WRAPPED.href}
          aria-current={isCurrent(WRAPPED.href) ? "page" : undefined}
          className="flex min-h-13 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-accent-text"
        >
          <span className="flex h-7 w-13 items-center justify-center rounded-pill bg-accent-fill text-accent-fill-contrast">
            <Icon path={WRAPPED.icon} className="size-5" />
          </span>
          {WRAPPED.label}
        </Link>
      )}
    </nav>
  );
}

type WrappedProps = { wrappedYear?: WrappedYear };

function DesktopNavLive({ wrappedYear }: WrappedProps) {
  return <DesktopLinks isCurrent={useCurrent()} wrappedYear={wrappedYear} />;
}

function SectionTitleLive() {
  return <SectionTitle isCurrent={useCurrent()} />;
}

function BottomNavLive({ wrappedYear }: WrappedProps) {
  return <BottomLinks isCurrent={useCurrent()} wrappedYear={wrappedYear} />;
}

export function DesktopNav({ wrappedYear }: WrappedProps) {
  return (
    <Suspense fallback={<DesktopLinks isCurrent={NONE} wrappedYear={wrappedYear} />}>
      <DesktopNavLive wrappedYear={wrappedYear} />
    </Suspense>
  );
}

export function MobileSectionTitle() {
  return (
    <Suspense fallback={<SectionTitle isCurrent={NONE} />}>
      <SectionTitleLive />
    </Suspense>
  );
}

export function BottomNav({ wrappedYear }: WrappedProps) {
  return (
    <Suspense fallback={<BottomLinks isCurrent={NONE} wrappedYear={wrappedYear} />}>
      <BottomNavLive wrappedYear={wrappedYear} />
    </Suspense>
  );
}
