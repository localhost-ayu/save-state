import { ViewTransition, type Key, type ReactNode } from "react";

const SLIDE = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

/**
 * Slides page content in the direction of the navigation. Links say which way with
 * transitionTypes={["nav-forward"]} or ["nav-back"]; untyped navigations (browser back) don't slide.
 * Pass `id` when the same route swaps content (e.g. ?year=), so the old and new content can slide.
 */
export function Page({ id, children }: { id?: Key; children: ReactNode }) {
  return (
    <ViewTransition key={id} enter={SLIDE} exit={SLIDE} default="none">
      {children}
    </ViewTransition>
  );
}
