"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Story = { file: File; url: string; canShare: boolean };

const previewClass =
  "aspect-[9/16] w-[min(14rem,calc(45dvh*0.5625))] self-center rounded-card border border-border shadow-[0_24px_60px_rgb(0_0_0/0.35)]";
const secondaryClass =
  "wrapped-press flex min-h-12 w-full items-center justify-center rounded-card border border-border bg-surface-solid px-3 text-sm font-semibold";
const primaryClass =
  "wrapped-press flex min-h-14 w-full items-center justify-center rounded-card bg-accent-fill px-4 text-base font-bold text-accent-fill-contrast shadow-[0_10px_28px_rgb(0_0_0/0.28)] disabled:opacity-60";

export function WrappedShare({
  src,
  fileName,
  title,
  alt,
  fallback,
  children,
}: {
  src: string;
  fileName: string;
  title: string;
  alt: string;
  fallback: ReactNode;
  children: ReactNode;
}) {
  const [story, setStory] = useState<Story | "loading" | "error">("loading");
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    fetch(src, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Story image failed with ${response.status}`);
        return response.blob();
      })
      .then((blob) => {
        const file = new File([blob], fileName, { type: "image/png" });
        url = URL.createObjectURL(blob);
        setStory({ file, url, canShare: navigator.canShare?.({ files: [file] }) ?? false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setStory("error");
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, fileName]);

  async function share(file: File) {
    try {
      await navigator.share({ files: [file], title });
      setShared(true);
    } catch {
      // Closing the share sheet rejects too; nothing to report.
    }
  }

  const ready = typeof story === "object" ? story : null;
  const download = ready && (
    <a href={ready.url} download={fileName} className={ready.canShare ? secondaryClass : primaryClass}>
      Baixar imagem
    </a>
  );

  return (
    <>
      {ready ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ready.url} alt={alt} className={cn(previewClass, "object-cover")} />
      ) : (
        <div aria-busy={story === "loading"} className="contents">
          {fallback}
        </div>
      )}
      <div className="mt-auto flex flex-col gap-2.5">
        {ready?.canShare && (
          <button type="button" onClick={() => share(ready.file)} className={primaryClass}>
            <span aria-live="polite">{shared ? "Story pronto ✓" : "Compartilhar story"}</span>
          </button>
        )}
        {download}
        {story === "loading" && (
          <button type="button" disabled className={primaryClass}>
            Gerando imagem…
          </button>
        )}
        {story === "error" && (
          <p role="status" className="text-center text-sm text-muted">
            Não deu para gerar a imagem agora.
          </p>
        )}
        {children}
      </div>
    </>
  );
}
