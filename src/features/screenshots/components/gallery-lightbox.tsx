"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatPartialDate } from "@/features/timeline/lib";
import { todayIso } from "@/lib/dates";
import { mediaUrl } from "@/lib/media";
import type { GalleryShot } from "../queries";

export type LightboxShot = Pick<GalleryShot, "storage_path" | "caption" | "width" | "height" | "created_at" | "entry">;

type Props = {
  shot: LightboxShot | undefined;
  linkGame: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
};

export function shotAlt(shot: LightboxShot) {
  return shot.caption ?? `Screenshot de ${shot.entry.game.title}`;
}

export function GalleryLightbox({ shot, linkGame, onClose, onPrev, onNext }: Props) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") onPrev?.();
    if (event.key === "ArrowRight") onNext?.();
  });
  const open = Boolean(shot);

  useEffect(() => {
    if (!open) return;
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const title = shot?.entry.game.title;

  return (
    <Dialog
      open={open}
      wide
      onClose={onClose}
      title={
        shot && linkGame ? (
          <Link href={`/games/${shot.entry.id}`} className="hover:underline">
            {title}
          </Link>
        ) : (
          title
        )
      }
    >
      {shot && (
        <>
          <figure className="flex flex-col gap-3">
            <Image
              src={mediaUrl(shot.storage_path)}
              alt={shotAlt(shot)}
              width={shot.width ?? 1600}
              height={shot.height ?? 900}
              sizes="(min-width: 1024px) 64rem, 100vw"
              unoptimized
              className="max-h-[65vh] w-full rounded-control bg-black object-contain"
            />
            <figcaption aria-live="polite" className="flex flex-col gap-1">
              {shot.caption && <p className="text-[15px] whitespace-pre-line">{shot.caption}</p>}
              <span className="font-label text-xs text-muted">
                {formatPartialDate({ date: todayIso(new Date(shot.created_at)), precision: "day" })}
              </span>
            </figcaption>
          </figure>
          <div className="flex justify-between gap-2">
            <Button variant="secondary" onClick={onPrev} disabled={!onPrev}>
              <span aria-hidden="true">←</span> Anterior
            </Button>
            <Button variant="secondary" onClick={onNext} disabled={!onNext}>
              Próxima <span aria-hidden="true">→</span>
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
