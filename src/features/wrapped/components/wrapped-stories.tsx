"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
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

const INTERACTIVE = "a, button, input, select, textarea, label";
const HOLD_MS = 300;
const SWIPE_PX = 40;

function inEditor(target: EventTarget | null, player: HTMLDialogElement | null) {
  const dialog = target instanceof Element ? target.closest("dialog") : null;
  return dialog !== null && dialog !== player;
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-5"
    >
      <path d={path} />
    </svg>
  );
}

const controlClass =
  "flex size-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface-raised hover:text-text disabled:opacity-40";

export function WrappedStories({ wrapped, profile, closeHref, closeLabel, owner = false }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [holding, setHolding] = useState(false);
  const press = useRef<{ x: number; y: number; at: number } | null>(null);
  const player = useRef<HTMLDialogElement>(null);

  const slides = visibleSlides(wrapped);
  const [state, dispatch] = useReducer(
    (current: StoryState, action: StoryAction) => storyStep(current, action, slides.length),
    { index: 0, paused: false },
  );
  const index = Math.min(state.index, slides.length - 1);
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  const paused = state.paused || holding || editing;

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
      if (inEditor(target, player.current) || target?.closest("input, select, textarea")) return;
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

  function onPointerDown(event: PointerEvent) {
    if (inEditor(event.target, player.current)) {
      press.current = null;
      return;
    }
    press.current = { x: event.clientX, y: event.clientY, at: Date.now() };
    setHolding(true);
  }

  function onPointerUp(event: PointerEvent) {
    setHolding(false);
    const start = press.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
      press.current = null;
      dispatch({ type: dx < 0 ? "next" : "prev" });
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
    dispatch({ type: event.clientX - rect.left < rect.width / 3 ? "prev" : "next" });
  }

  return (
    <dialog
      ref={player}
      aria-roledescription="stories"
      aria-label={`Retrospectiva ${wrapped.year} de ${profile.displayName ?? profile.username}`}
      data-wrapped-paused={paused ? "" : undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        router.push(closeHref);
      }}
      className="m-0 size-full max-h-none max-w-none justify-center border-0 bg-background p-0 backdrop:bg-background open:flex sm:py-6"
    >
      <ThemeBackdrop theme={profile.theme} />
      <div className="flex h-dvh w-full max-w-md flex-col gap-2 surface p-3 text-text sm:h-full sm:rounded-card">
        <ol aria-hidden="true" className="flex gap-1">
          {slides.map((item, position) => (
            <li key={item.id} className="h-1 flex-1 overflow-hidden rounded-pill bg-border-strong">
              <span
                className={cn(
                  "block h-full origin-left bg-text",
                  position > index && "scale-x-0",
                  position === index && "animate-[wrapped-grow_linear_forwards] motion-reduce:animate-none",
                )}
                style={position === index ? { animationDuration: `${item.duration}ms` } : undefined}
                onAnimationEnd={position === index && !isLast ? () => dispatch({ type: "next" }) : undefined}
              />
            </li>
          ))}
        </ol>

        <div className="flex items-center gap-2">
          <Avatar profile={profile} className="size-8 text-sm" />
          <span className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">@{profile.username}</span>
            <span className="text-muted"> · Retrospectiva {wrapped.year}</span>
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
          <Link href={closeHref} aria-label={closeLabel} className={controlClass}>
            <Icon path="M6 6l12 12M18 6 6 18" />
          </Link>
        </div>

        <p aria-live="polite" className="sr-only">
          {`${index + 1} de ${slides.length}: ${slide.label}`}
        </p>

        <div
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onClick={onClick}
          onContextMenu={(event) => event.preventDefault()}
          className="flex min-h-0 flex-1 touch-pan-y overflow-y-auto select-none [-webkit-touch-callout:none]"
        >
          <section
            key={slide.id}
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${slides.length}: ${slide.label}`}
            className="flex min-h-full w-full animate-[wrapped-enter_350ms_ease-out] flex-col px-1 py-2 motion-reduce:animate-none"
          >
            <slide.Content
              wrapped={wrapped}
              profile={profile}
              linkGames={owner}
              topFiveAction={owner && <TopFiveEditor wrapped={wrapped} onOpenChange={setEditing} />}
              closing={
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => dispatch({ type: "go", index: 0 })}>
                    Ver de novo
                  </Button>
                  <Link
                    href={closeHref}
                    className="inline-flex min-h-11 items-center rounded-control bg-accent-fill px-4 text-sm font-medium text-accent-fill-contrast hover:opacity-90"
                  >
                    {closeLabel}
                  </Link>
                </div>
              }
            />
          </section>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => dispatch({ type: "prev" })}
            disabled={index === 0}
            aria-label="Slide anterior"
            className={controlClass}
          >
            <Icon path="M15 6l-6 6 6 6" />
          </button>
          <span aria-hidden="true" className="font-label text-xs text-muted">
            {index + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: "next" })}
            disabled={isLast}
            aria-label="Próximo slide"
            className={controlClass}
          >
            <Icon path="M9 6l6 6-6 6" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
