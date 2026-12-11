"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useLocalPreference } from "@/lib/use-local-preference";
import { MOTION_PRESETS, MOTION_STORAGE_KEY, applyMotion, parseMotion, type MotionSettings } from "./motion.config";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Current motion settings: the stored choice, else Off when the OS asks for reduced motion, else Default. */
export function useMotion() {
  const [raw, setRaw] = useLocalPreference(MOTION_STORAGE_KEY, "");
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
  const stored = useMemo(() => parseMotion(raw), [raw]);
  const settings = stored ?? (reduced ? MOTION_PRESETS.off : MOTION_PRESETS.default);

  useEffect(() => applyMotion(stored), [stored]);

  const update = useCallback((next: MotionSettings) => setRaw(JSON.stringify(next)), [setRaw]);
  const reset = useCallback(() => setRaw(""), [setRaw]);

  return { settings, isCustomized: stored !== null, update, reset };
}
