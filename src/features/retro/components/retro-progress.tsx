import type { RetroProgress as Progress } from "../queries";
import { MarkPlatinumButton } from "./mark-platinum-button";
import { RetroAwardBadge } from "./retro-award";

export function RetroProgress({
  entryId,
  progress,
  isPlatinum,
}: {
  entryId: string;
  progress: Progress;
  isPlatinum: boolean;
}) {
  const { earned, earned_hardcore, total, award } = progress;
  const percent = total > 0 ? Math.round((earned / total) * 100) : 0;

  return (
    <section aria-labelledby="retro-progress-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="retro-progress-title" className="font-label text-xs tracking-[0.08em] text-muted uppercase">
          RetroAchievements
        </h2>
        <RetroAwardBadge award={award} />
      </div>
      <div aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-surface-raised">
        <div className="h-full grow-x rounded-pill bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm">
        {earned} de {total} conquistas ({percent}%)
        {earned_hardcore > 0 && <span className="text-muted"> · {earned_hardcore} no hardcore</span>}
      </p>
      {award === "mastered" && <MarkPlatinumButton entryId={entryId} isPlatinum={isPlatinum} />}
    </section>
  );
}
