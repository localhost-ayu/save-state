import { todayIso } from "@/lib/dates";

type PreviewEnv = { WRAPPED_PREVIEW?: string; NODE_ENV?: string };

export function wrappedYear(now = new Date()): number | null {
  const [year, month, day] = todayIso(now).split("-").map(Number);
  if (month === 12) return year;
  if (month === 1 && day <= 3) return year - 1;
  return null;
}

export function isWrappedOpen(now = new Date()) {
  return wrappedYear(now) !== null;
}

export function isWrappedPreview(env: PreviewEnv = process.env) {
  return env.WRAPPED_PREVIEW === "1" && env.NODE_ENV !== "production";
}

export function isWrappedYearAvailable(year: number, now = new Date(), preview = isWrappedPreview()) {
  if (preview) return year <= Number(todayIso(now).slice(0, 4));
  return year === wrappedYear(now);
}

export function availableWrappedYear(now = new Date(), preview = isWrappedPreview()) {
  return wrappedYear(now) ?? (preview ? Number(todayIso(now).slice(0, 4)) : null);
}
