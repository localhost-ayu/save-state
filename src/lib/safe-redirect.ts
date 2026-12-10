export function safeRedirect(next: string | null | undefined, base: string, fallback = "/library") {
  const origin = new URL(base).origin;
  const target = next?.startsWith("/") ? new URL(next, origin) : null;
  return target?.origin === origin ? target : new URL(fallback, origin);
}
