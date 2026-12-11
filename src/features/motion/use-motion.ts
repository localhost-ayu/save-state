"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useLocalPreference } from "@/lib/use-local-preference";
import { MOTION_PRESETS, MOTION_STORAGE_KEY, applyMotion, parseMotion, type MotionSettings } from "./motion.config";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useMotion() {
  const [raw, setRaw] = useLocalPreference(MOTION_STORAGE_KEY, "");
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
  const stored = useMemo(() => parseMotion(raw), [raw]);
  const settings = stored ?? (reduced ? MOTION_PRESETS.off : MOTION_PRESETS.default);

  const update = useCallback(
    (next: MotionSettings) => {
      applyMotion(next);
      setRaw(JSON.stringify(next));
    },
    [setRaw],
  );
  const reset = useCallback(() => {
    applyMotion(null);
    setRaw("");
  }, [setRaw]);

  return { settings, isCustomized: stored !== null, update, reset };
}
