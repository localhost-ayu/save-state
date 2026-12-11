"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = { open: boolean; title: ReactNode; onClose: () => void; wide?: boolean; children: ReactNode };

export function Dialog({ open, title, onClose, wide, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const trigger = document.activeElement;
      dialog.showModal();
      if (trigger instanceof HTMLElement && trigger !== document.body) {
        const from = trigger.getBoundingClientRect();
        const to = dialog.getBoundingClientRect();
        dialog.style.setProperty(
          "--origin",
          `${from.left + from.width / 2 - to.left}px ${from.top + from.height / 2 - to.top}px`,
        );
      }
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={cn(
        "m-auto max-h-[85vh] overflow-y-auto rounded-card surface bg-surface-solid p-0 text-text backdrop:bg-black/70",
        wide ? "w-[min(64rem,calc(100vw-2rem))]" : "w-[min(40rem,calc(100vw-2rem))]",
      )}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar"
            className="flex size-11 items-center justify-center rounded-control text-muted hover:bg-surface-raised hover:text-text"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="size-5"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
