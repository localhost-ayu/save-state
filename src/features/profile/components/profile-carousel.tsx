"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { GalleryLightbox, shotAlt } from "@/features/screenshots/components/gallery-lightbox";
import { mediaUrl } from "@/lib/media";
import type { PublicProfile } from "../queries";

type Props = { shots: PublicProfile["gallery"]; username: string; linkGame: boolean };

export function ProfileCarousel({ shots, username, linkGame }: Props) {
  const stripRef = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  const [openIndex, setOpenIndex] = useState(-1);

  function updateEnds() {
    const strip = stripRef.current;
    if (!strip) return;
    setEnds({
      start: strip.scrollLeft <= 1,
      end: strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1,
    });
  }

  useEffect(() => {
    updateEnds();
    window.addEventListener("resize", updateEnds);
    return () => window.removeEventListener("resize", updateEnds);
  }, []);

  function scroll(direction: 1 | -1) {
    const strip = stripRef.current;
    strip?.scrollBy({ left: direction * strip.clientWidth });
  }

  function closeLightbox() {
    document.getElementById(`carousel-${shots[openIndex]?.id}`)?.focus();
    setOpenIndex(-1);
  }

  return (
    <>
      <ul
        ref={stripRef}
        onScroll={updateEnds}
        aria-label="Screenshots"
        className="-mx-5 flex snap-row scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto scroll-smooth px-5"
      >
        {shots.map((shot, index) => (
          <li key={shot.id} className="w-[80%] shrink-0 sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]">
            <button
              id={`carousel-${shot.id}`}
              type="button"
              onClick={() => setOpenIndex(index)}
              className="group flex w-full flex-col gap-1.5 text-left"
            >
              <Image
                src={mediaUrl(shot.storage_path)}
                alt={shotAlt(shot)}
                width={shot.width ?? 1600}
                height={shot.height ?? 900}
                sizes="(min-width: 1024px) 340px, (min-width: 640px) 50vw, 80vw"
                unoptimized
                className="aspect-video w-full rounded-control bg-surface-raised object-cover transition group-hover:opacity-90"
              />
              <span aria-hidden="true" className="line-clamp-1 text-xs text-muted">
                {shot.caption ?? shot.entry.game.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-2">
        <Link href={`/u/${username}/gallery`} className={buttonClass("secondary")}>
          Ver galeria
        </Link>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="w-11 px-0"
            onClick={() => scroll(-1)}
            disabled={ends.start}
            aria-label="Screenshots anteriores"
          >
            <span aria-hidden="true">←</span>
          </Button>
          <Button
            variant="secondary"
            className="w-11 px-0"
            onClick={() => scroll(1)}
            disabled={ends.end}
            aria-label="Próximas screenshots"
          >
            <span aria-hidden="true">→</span>
          </Button>
        </div>
      </div>

      <GalleryLightbox
        shot={shots[openIndex]}
        linkGame={linkGame}
        onClose={closeLightbox}
        onPrev={openIndex > 0 ? () => setOpenIndex(openIndex - 1) : undefined}
        onNext={openIndex < shots.length - 1 ? () => setOpenIndex(openIndex + 1) : undefined}
      />
    </>
  );
}
