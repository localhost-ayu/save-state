"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { updateScreenshots } from "../actions";
import type { GalleryShot } from "../queries";

export type ShotPatch = Partial<Pick<GalleryShot, "caption" | "is_private" | "show_on_profile">>;

type Props = { open: boolean; shots: GalleryShot[]; onClose: () => void; onSaved: (patch: ShotPatch) => void };

function BatchForm({ shots, onSaved }: Pick<Props, "shots" | "onSaved">) {
  const single = shots.length === 1;
  const plural = single ? "" : "s";
  const [caption, setCaption] = useState(single ? (shots[0].caption ?? "") : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function apply(patch: ShotPatch) {
    setError(null);
    startTransition(async () => {
      const result = await updateScreenshots({
        ids: shots.map((shot) => shot.id),
        caption: patch.caption,
        isPrivate: patch.is_private,
        showOnProfile: patch.show_on_profile,
      });
      if (result.ok) onSaved(patch);
      else setError(result.error);
    });
  }

  return (
    <>
      <p className="text-sm text-muted">Screenshots privadas nunca aparecem no perfil, mesmo marcadas.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" disabled={pending} onClick={() => apply({ show_on_profile: true })}>
          Mostrar no perfil
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => apply({ show_on_profile: false })}>
          Tirar do perfil
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => apply({ is_private: true })}>
          Tornar privada{plural}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={() => apply({ is_private: false })}>
          Tornar pública{plural}
        </Button>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply({ caption: caption.trim() || null });
        }}
        className="flex flex-col gap-2 border-t border-border pt-4"
      >
        <label className="flex flex-col gap-1.5 text-sm">
          Legenda
          <textarea
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            rows={3}
            maxLength={2000}
            className="rounded-control border border-border-strong bg-surface-solid p-2 text-text"
          />
        </label>
        {!single && (
          <p className="text-xs text-muted">Vale para todas as selecionadas. Deixe vazio para remover as legendas.</p>
        )}
        <Button type="submit" disabled={pending} className="self-end">
          Salvar legenda
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}
    </>
  );
}

export function GalleryBatchEdit({ open, shots, onClose, onSaved }: Props) {
  const title = shots.length === 1 ? "Editar 1 screenshot" : `Editar ${shots.length} screenshots`;
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      <BatchForm shots={shots} onSaved={onSaved} />
    </Dialog>
  );
}
