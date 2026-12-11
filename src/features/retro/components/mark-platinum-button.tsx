"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updateEntry } from "@/features/library/actions";
import { PlatinumTrophy } from "@/features/library/components/platinum-trophy";

export function MarkPlatinumButton({ entryId, isPlatinum }: { entryId: string; isPlatinum: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const marked = useRef(false);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (isPlatinum && marked.current) status.current?.focus();
  }, [isPlatinum]);

  if (isPlatinum)
    return (
      <p ref={status} tabIndex={-1} className="flex items-center gap-2 self-start text-sm font-medium">
        <span aria-hidden="true">
          <PlatinumTrophy className="size-4" />
        </span>
        Platinado
      </p>
    );

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Você masterizou este jogo. Quer marcar como platinado também?</p>
      <Button
        variant="secondary"
        disabled={pending}
        className="self-start"
        onClick={() =>
          startTransition(async () => {
            const result = await updateEntry({ id: entryId, isPlatinum: true });
            marked.current = result.ok;
            setError(result.ok ? null : result.error);
          })
        }
      >
        <PlatinumTrophy className="size-4" /> {pending ? "Marcando…" : "Marcar como platinado"}
      </Button>
      {error && (
        <p role="alert" className="text-sm font-medium text-text">
          {error}
        </p>
      )}
    </div>
  );
}
