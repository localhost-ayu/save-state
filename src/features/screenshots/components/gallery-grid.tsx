"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/media";
import { loadMyGalleryPage, loadPublicGalleryPage } from "../actions";
import { MAX_BATCH_SIZE } from "../lib";
import type { GalleryPage, GalleryShot } from "../queries";
import type { GalleryFilters } from "../schemas";
import { GalleryBatchEdit, type ShotPatch } from "./gallery-batch-edit";
import { GalleryLightbox, shotAlt } from "./gallery-lightbox";

type Props = { page: GalleryPage; filters: GalleryFilters; publicUserId?: string };

const SIZES = "(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw";

function focusShot(id: string) {
  document.getElementById(`shot-${id}`)?.focus();
}

const BADGE = "rounded-pill bg-black/60 px-2 py-0.5 font-label text-[10px] text-white";

function Badges({ shot }: { shot: GalleryShot }) {
  const onProfile = shot.show_on_profile && !shot.is_private;
  if (!shot.is_private && !onProfile) return null;
  return (
    <span className="pointer-events-none absolute right-1.5 bottom-1.5 flex flex-wrap justify-end gap-1">
      {shot.is_private && <span className={BADGE}>Privada</span>}
      {onProfile && <span className={BADGE}>No perfil</span>}
    </span>
  );
}

function Thumb({ shot }: { shot: GalleryShot }) {
  return (
    <Image
      src={mediaUrl(shot.storage_path)}
      alt={shotAlt(shot)}
      width={shot.width ?? 1600}
      height={shot.height ?? 900}
      sizes={SIZES}
      unoptimized
      className="w-full bg-surface-raised transition group-hover:opacity-90"
    />
  );
}

export function GalleryGrid({ page, filters, publicUserId }: Props) {
  const editable = !publicUserId;
  const [shots, setShots] = useState(page.shots);
  const [cursor, setCursor] = useState(page.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const loadingRef = useRef(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const selectRef = useRef<HTMLButtonElement>(null);

  const openIndex = shots.findIndex((shot) => shot.id === openId);
  const hasNext = openIndex < shots.length - 1 || Boolean(cursor);
  const selectedShots = shots.filter((shot) => selected.has(shot.id));

  async function loadMore() {
    if (!cursor || loadingRef.current) return [];
    const hadFocus = document.activeElement === moreRef.current;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    const result = await (
      publicUserId
        ? loadPublicGalleryPage({ userId: publicUserId, ...filters, cursor })
        : loadMyGalleryPage({ ...filters, cursor })
    ).catch(() => null);
    loadingRef.current = false;
    setLoading(false);
    if (!result?.ok) {
      setError(result?.error ?? "Não foi possível carregar mais screenshots");
      return [];
    }
    const seen = new Set(shots.map((shot) => shot.id));
    const fresh = result.data.shots.filter((shot) => !seen.has(shot.id));
    flushSync(() => {
      setShots((current) => [...current, ...fresh]);
      setCursor(result.data.nextCursor);
    });
    if (hadFocus && !result.data.nextCursor && fresh[0]) focusShot(fresh[0].id);
    return fresh;
  }

  async function showNext() {
    if (openIndex < shots.length - 1) return setOpenId(shots[openIndex + 1].id);
    const [next] = await loadMore();
    if (next) setOpenId(next.id);
  }

  function closeLightbox() {
    if (openId) focusShot(openId);
    setOpenId(null);
  }

  function toggleSelecting() {
    setSelecting(!selecting);
    setSelected(new Set());
    setMessage(null);
  }

  function stopSelecting() {
    toggleSelecting();
    selectRef.current?.focus();
  }

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(next);
    setMessage(null);
  }

  function saved(patch: ShotPatch) {
    setShots((current) => current.map((shot) => (selected.has(shot.id) ? { ...shot, ...patch } : shot)));
    setEditing(false);
    setMessage(selected.size === 1 ? "1 screenshot atualizada" : `${selected.size} screenshots atualizadas`);
  }

  if (shots.length === 0) {
    return <p className="rounded-card scrim px-4 py-10 text-center text-page">Nenhuma screenshot com esses filtros.</p>;
  }

  return (
    <>
      {editable && (
        <Button ref={selectRef} variant="secondary" onClick={toggleSelecting} className="self-end">
          {selecting ? "Cancelar seleção" : "Selecionar"}
        </Button>
      )}

      <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {shots.map((shot) => (
          <li key={shot.id} className="mb-3 break-inside-avoid">
            {selecting ? (
              <label className="group relative block cursor-pointer overflow-hidden rounded-card outline-offset-2 has-checked:outline-3 has-checked:outline-accent">
                <Thumb shot={shot} />
                <input
                  id={`shot-${shot.id}`}
                  type="checkbox"
                  checked={selected.has(shot.id)}
                  disabled={!selected.has(shot.id) && selected.size >= MAX_BATCH_SIZE}
                  onChange={(event) => toggle(shot.id, event.target.checked)}
                  className="absolute top-2 left-2 size-5 accent-[var(--accent)]"
                />
                <Badges shot={shot} />
              </label>
            ) : (
              <button
                id={`shot-${shot.id}`}
                type="button"
                onClick={() => setOpenId(shot.id)}
                className="group relative block w-full overflow-hidden rounded-card"
              >
                <Thumb shot={shot} />
                {editable && <Badges shot={shot} />}
              </button>
            )}
          </li>
        ))}
      </ul>

      <div className="flex flex-col items-center gap-2">
        <p role="status" className={error ? "rounded-control scrim px-3 py-2 text-sm text-page" : "sr-only"}>
          {error ?? (loading ? "Carregando mais screenshots…" : "")}
        </p>
        {cursor && (
          <Button ref={moreRef} variant="secondary" onClick={loadMore} aria-busy={loading}>
            {error ? "Tentar de novo" : loading ? "Carregando…" : "Carregar mais"}
          </Button>
        )}
      </div>

      {selecting && (
        <div className="sticky bottom-[6.5rem] z-20 flex items-center gap-2 self-center rounded-card surface p-2 text-text shadow-xl sm:bottom-4">
          <p role="status" className="px-2 text-sm">
            {message ?? (selected.size === 1 ? "1 selecionada" : `${selected.size} selecionadas`)}
          </p>
          <Button onClick={() => setEditing(true)} disabled={selected.size === 0}>
            Editar
          </Button>
          <Button variant="ghost" onClick={stopSelecting}>
            Cancelar
          </Button>
        </div>
      )}

      <GalleryLightbox
        shot={shots[openIndex]}
        linkGame={editable}
        onClose={closeLightbox}
        onPrev={openIndex > 0 ? () => setOpenId(shots[openIndex - 1].id) : undefined}
        onNext={hasNext ? showNext : undefined}
      />
      {editable && (
        <GalleryBatchEdit open={editing} shots={selectedShots} onClose={() => setEditing(false)} onSaved={saved} />
      )}
    </>
  );
}
