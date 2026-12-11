"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { ThemeBackdrop } from "@/features/appearance/components/theme-style";
import { cn } from "@/lib/cn";
import type { Wrapped } from "../lib";
import type { WrappedPage } from "../queries";
import { storyStep, type StoryAction, type StoryState } from "../stories";
import { TopFiveEditor } from "./top-five-editor";
import { Avatar, visibleSlides } from "./wrapped-slides";

type Props = {
  wrapped: Wrapped;
  profile: WrappedPage["profile"];
  closeHref: Route;
  closeLabel: string;
  owner?: boolean;
};

type PlayerState = StoryState & { dir: 1 | -1; bump: number };
type Press = { x: number; y: number; at: number; dragging: boolean };

const INTERACTIVE = "a, button, input, select, textarea, label, [data-wrapped-scroll]";
const HOLD_MS = 300;
const SWIPE_PX = 40;
const DRAG_START_PX = 8;
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

function inEditor(target: EventTarget | null, player: HTMLDialogElement | null) {
  const dialog = target instanceof Element ? target.closest("dialog") : null;
  return dialog !== null && dialog !== player;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Past the first or last slide the drag resists more the further it goes, so it never runs away. */
function resist(dx: number, width: number) {
  return Math.sign(dx) * (1 - 1 / ((Math.abs(dx) * 0.55) / width + 1)) * width;
}

function Icon({ path, className = "size-5" }: { path: string; className?: string }) {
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

const controlClass =
  "wrapped-press flex size-11 shrink-0 items-center justify-center rounded-control text-text hover:bg-surface-raised";
const frameHeight = "md:h-[min(52.75rem,calc(100dvh-3rem))]";
const sideClass = cn(
  "group wrapped-press flex items-center justify-center text-text disabled:opacity-35",
  "max-md:pointer-events-none max-md:absolute max-md:top-1/2 max-md:z-10 max-md:-translate-y-1/2 max-md:opacity-0 max-md:focus-visible:pointer-events-auto max-md:focus-visible:opacity-100",
  "md:w-30 md:shrink-0 md:rounded-card",
  frameHeight,
);
const chipClass =
  "flex size-14 items-center justify-center rounded-full border border-border bg-surface-solid transition-colors group-hover:border-border-strong";

export function WrappedStories({ wrapped, profile, closeHref, closeLabel, owner = false }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [holding, setHolding] = useState(false);
  const press = useRef<Press | null>(null);
  const player = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  const slides = visibleSlides(wrapped);
  const [state, dispatch] = useReducer(
    (current: PlayerState, action: StoryAction): PlayerState => {
      const next = storyStep(current, action, slides.length);
      if (next.index !== current.index) return { ...next, dir: next.index > current.index ? 1 : -1 };
      if (action.type === "next" || action.type === "prev")
        return { ...next, dir: action.type === "next" ? 1 : -1, bump: current.bump + 1 };
      return next;
    },
    { index: 0, paused: false, dir: 1, bump: 0 },
  );
  const index = Math.min(state.index, slides.length - 1);
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  const paused = state.paused || holding || editing;
  const name = profile.displayName ?? profile.username;

  useEffect(() => {
    const dialog = player.current;
    if (dialog && !dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null;
      if (inEditor(target, player.current) || target?.closest("input, select, textarea, [data-wrapped-scroll]")) return;
      if (event.key === "ArrowRight") dispatch({ type: "next" });
      else if (event.key === "ArrowLeft") dispatch({ type: "prev" });
      else if (event.key === " " && !target?.closest("a, button")) {
        event.preventDefault();
        dispatch({ type: "toggle" });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function settle() {
    const element = frame.current;
    if (!element || !element.style.transform) return;
    element.style.transition = `transform 450ms ${SPRING}`;
    element.style.transform = "";
  }

  function release() {
    setHolding(false);
    settle();
  }

  function onPointerDown(event: PointerEvent) {
    if (!event.isPrimary) return;
    if (inEditor(event.target, player.current)) {
      press.current = null;
      return;
    }
    const scrolling = event.target instanceof Element && event.target.closest("[data-wrapped-scroll]");
    press.current = scrolling ? null : { x: event.clientX, y: event.clientY, at: Date.now(), dragging: false };
    setHolding(true);
  }

  function onPointerMove(event: PointerEvent) {
    if (!event.isPrimary) return;
    const start = press.current;
    const element = frame.current;
    if (!start || !element || event.buttons === 0 || reducedMotion()) return;
    const dx = event.clientX - start.x;
    if (!start.dragging && (Math.abs(dx) < DRAG_START_PX || Math.abs(dx) < Math.abs(event.clientY - start.y))) return;
    start.dragging = true;
    const atEdge = (index === 0 && dx > 0) || (isLast && dx < 0);
    element.style.transition = "none";
    element.style.transform = `translateX(${atEdge ? resist(dx, element.offsetWidth) : dx}px)`;
  }

  function onPointerUp(event: PointerEvent) {
    if (!event.isPrimary) return;
    release();
    const start = press.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
      press.current = null;
      dispatch({ type: dx < 0 ? "next" : "prev" });
    } else if (start.dragging) {
      press.current = null;
    }
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const start = press.current;
    press.current = null;
    if (!start || Date.now() - start.at > HOLD_MS) return;
    if (
      inEditor(event.target, player.current) ||
      (event.target instanceof Element && event.target.closest(INTERACTIVE))
    )
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    dispatch({ type: event.clientX - rect.left < rect.width * 0.35 ? "prev" : "next" });
  }

  return (
    <dialog
      ref={player}
      aria-roledescription="stories"
      aria-label={`Retrospectiva ${wrapped.year} de ${name}`}
      data-wrapped-paused={paused ? "" : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        router.push(closeHref);
      }}
      className="m-0 size-full max-h-none max-w-none items-center justify-center gap-2 overflow-hidden border-0 bg-background p-0 text-page backdrop:bg-background open:flex sm:py-6"
    >
      <ThemeBackdrop theme={profile.theme} />

      <nav aria-label="Slides do Wrapped" className="mr-6 hidden w-65 flex-col gap-1 rounded-card scrim p-3 xl:flex">
        <p className="mb-4 flex items-center gap-2.5 font-display text-[22px] leading-none font-bold">
          <Icon
            path="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 3v5h7V3M7 21v-7h10v7"
            className="size-7"
          />
          Wrapped {wrapped.year}
        </p>
        {slides.map((item, position) => (
          <button
            key={item.id}
            type="button"
            aria-current={position === index ? "step" : undefined}
            onClick={() => dispatch({ type: "go", index: position })}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-control border px-3.5 text-left text-[15px] font-medium",
              position === index
                ? "border-border bg-surface-solid text-text"
                : "border-transparent hover:border-border",
            )}
          >
            <span className="font-label text-[11px] font-semibold opacity-75">
              {String(position + 1).padStart(2, "0")}
            </span>
            {item.label}
          </button>
        ))}
        <p className="mt-4 text-[13px] leading-normal text-page-muted">
          Use ← → ou clique nas laterais do story. Esc fecha.
        </p>
      </nav>

      <button
        type="button"
        onClick={() => dispatch({ type: "prev" })}
        disabled={index === 0}
        aria-label="Slide anterior"
        className={cn(sideClass, "max-md:left-2")}
      >
        <span className={chipClass}>
          <Icon path="M15 6l-6 6 6 6" className="size-[22px]" />
        </span>
      </button>

      <div
        ref={frame}
        style={state.bump > 0 ? ({ "--wrapped-band": `${state.dir * -34}px` } as CSSProperties) : undefined}
        className={cn(
          "flex h-dvh w-full flex-col gap-2 overflow-hidden surface px-4 pt-3 text-text sm:h-full sm:max-w-[24.375rem] sm:rounded-card md:shrink-0 md:shadow-[0_30px_80px_rgb(0_0_0/0.45)]",
          frameHeight,
          state.bump > 0 &&
            (state.bump % 2
              ? "animate-[wrapped-band-a_500ms_cubic-bezier(0.34,1.56,0.64,1)]"
              : "animate-[wrapped-band-b_500ms_cubic-bezier(0.34,1.56,0.64,1)]"),
          "motion-reduce:animate-none",
        )}
      >
        <ol aria-hidden="true" className="flex gap-1">
          {slides.map((item, position) => (
            <li key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-border-strong">
              <span
                className={cn(
                  "block h-full origin-left",
                  position < index && "bg-text",
                  position > index && "scale-x-0",
                  position === index &&
                    "animate-[wrapped-grow_linear_forwards] bg-accent-text motion-reduce:animate-none",
                )}
                style={position === index ? { animationDuration: `${item.duration}ms` } : undefined}
                onAnimationEnd={position === index && !isLast ? () => dispatch({ type: "next" }) : undefined}
              />
            </li>
          ))}
        </ol>

        <div className="flex items-center gap-2.5">
          <Avatar profile={profile} className="size-7 text-[11px]" />
          <span className="min-w-0 flex-1 truncate font-label text-[11px] font-semibold tracking-[0.08em] uppercase">
            Save State · Wrapped {wrapped.year}
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: "toggle" })}
            aria-pressed={state.paused}
            aria-label="Pausar"
            className={controlClass}
          >
            <Icon path={state.paused ? "M7 5v14l12-7z" : "M8 5v14M16 5v14"} />
          </button>
          <Link href={closeHref} aria-label={closeLabel} className={cn(controlClass, "-mr-2")}>
            <Icon path="M6 6l12 12M18 6 6 18" />
          </Link>
        </div>

        <p aria-live="polite" className="sr-only">
          {`${index + 1} de ${slides.length}: ${slide.label}`}
        </p>

        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={release}
          onPointerLeave={release}
          onClick={onClick}
          onContextMenu={(event) => event.preventDefault()}
          className="-mx-4 flex min-h-0 flex-1 touch-pan-y overflow-y-auto select-none [-webkit-touch-callout:none]"
        >
          <section
            key={slide.id}
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${slides.length}: ${slide.label}`}
            style={{ "--wrapped-dx": `${state.dir * 28}px` } as CSSProperties}
            className="flex min-h-full w-full flex-col px-6 pt-6 pb-7"
          >
            <slide.Content
              wrapped={wrapped}
              profile={profile}
              linkGames={owner}
              paused={paused}
              topFiveAction={owner && <TopFiveEditor wrapped={wrapped} onOpenChange={setEditing} />}
              closing={
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "go", index: 0 })}
                    className="wrapped-press min-h-12 flex-1 rounded-card border border-border bg-surface-solid px-3 text-sm font-semibold"
                  >
                    Ver de novo
                  </button>
                  <Link
                    href={closeHref}
                    className="wrapped-press flex min-h-12 flex-1 items-center justify-center rounded-card border border-border bg-surface-solid px-3 text-center text-sm font-semibold"
                  >
                    {closeLabel}
                  </Link>
                </div>
              }
            />
          </section>
        </div>
      </div>

      <button
        type="button"
        onClick={() => dispatch({ type: "next" })}
        disabled={isLast}
        aria-label="Próximo slide"
        className={cn(sideClass, "max-md:right-2")}
      >
        <span className={chipClass}>
          <Icon path="M9 6l6 6-6 6" className="size-[22px]" />
        </span>
      </button>

      <div aria-hidden="true" className="ml-6 hidden w-65 flex-col gap-3 rounded-card scrim p-3 xl:flex">
        <p className="font-label text-[11px] font-semibold tracking-[0.1em] text-page-muted uppercase">
          Slide {index + 1} de {slides.length}
        </p>
        <p className="font-display text-[28px] leading-[1.1] font-bold">{slide.label}</p>
      </div>
    </dialog>
  );
}
