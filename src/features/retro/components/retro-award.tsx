import { cn } from "@/lib/cn";

const AWARD_LABELS: Partial<Record<string, string>> = {
  "beaten-softcore": "Zerado",
  "beaten-hardcore": "Zerado no hardcore",
  completed: "Completo",
  mastered: "Masterizado",
};

export function RetroAwardBadge({ award }: { award: string | null }) {
  const label = award && AWARD_LABELS[award];
  if (!label) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-2.5 py-0.5 font-label text-xs tracking-[0.06em] uppercase",
        award === "mastered"
          ? "border-accent-fill bg-accent-fill text-accent-fill-contrast"
          : "border-accent-text text-accent-text",
      )}
    >
      {label}
    </span>
  );
}
