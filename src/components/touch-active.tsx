"use client";

import { useEffect } from "react";

/** iOS Safari only applies :active (our press feedback) once the page has a touch listener. */
export function TouchActive() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  return null;
}
