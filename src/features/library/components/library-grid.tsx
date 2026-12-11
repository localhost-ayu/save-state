"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { loadLibraryPage } from "../actions";
import type { LibraryFilter } from "../pagination";
import type { LibraryPage } from "../queries";
import { GameCard } from "./game-card";

type Props = { page: LibraryPage; status?: LibraryFilter; search?: string };

export function LibraryGrid({ page, status, search }: Props) {
  const [initial, setInitial] = useState(page);
  const [entries, setEntries] = useState(page.entries);
  const [cursor, setCursor] = useState(page.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLParagraphElement>(null);

  if (page !== initial) {
    setInitial(page);
    setEntries(page.entries);
    setCursor(page.nextCursor);
    setError(null);
  }

  async function loadMore() {
    if (!cursor || loadingRef.current) return;
    const hadFocus = sentinelRef.current?.contains(document.activeElement) ?? false;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    const result = await loadLibraryPage({ status, search, cursor }).catch(() => null);
    loadingRef.current = false;
    setLoading(false);
    if (!result?.ok) {
      setError(result?.error ?? "Não foi possível carregar mais jogos");
      return;
    }
    setEntries((current) => {
      const seen = new Set(current.map((entry) => entry.id));
      return [...current, ...result.data.entries.filter((entry) => !seen.has(entry.id))];
    });
    setCursor(result.data.nextCursor);
    if (hadFocus && !result.data.nextCursor) requestAnimationFrame(() => endRef.current?.focus());
  }

  const onVisible = useEffectEvent(() => void loadMore());

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !cursor || error) return;
    const observer = new IntersectionObserver((items) => items[0]?.isIntersecting && onVisible(), {
      rootMargin: "400px",
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, error]);

  return (
    <>
      <div className="grid stagger grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {entries.map((entry, index) => (
          <GameCard key={entry.id} entry={entry} slot={index + 1} />
        ))}
      </div>
      <div ref={sentinelRef} className="flex flex-col items-center gap-2">
        <p role="status" className={error ? "rounded-control scrim px-3 py-2 text-sm text-page" : "sr-only"}>
          {error ?? (loading ? "Carregando mais jogos…" : "")}
        </p>
        {!cursor && entries.length > page.entries.length && (
          <p ref={endRef} tabIndex={-1} className="rounded-control scrim px-3 py-2 text-sm text-page-muted">
            Todos os jogos carregados
          </p>
        )}
        {cursor && (
          <Button variant="secondary" onClick={loadMore} aria-busy={loading}>
            {error ? "Tentar de novo" : loading ? "Carregando…" : "Carregar mais"}
          </Button>
        )}
      </div>
    </>
  );
}
