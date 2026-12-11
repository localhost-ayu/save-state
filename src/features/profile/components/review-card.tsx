import { GameCover } from "@/features/library/components/game-cover";
import { formatPartialDate } from "@/features/timeline/lib";
import { cn } from "@/lib/cn";
import type { PublicReview } from "../queries";

type Props = { review: PublicReview; heading: "h2" | "h3"; className?: string };

export function ReviewCard({ review, heading: Heading, className }: Props) {
  const { entry } = review;
  return (
    <article className={cn("flex flex-col gap-3", className)}>
      <header className="flex items-center gap-3">
        <GameCover
          title={entry.game.title}
          coverUrl={entry.game.cover_url}
          customCoverPath={entry.custom_cover_path}
          platform={entry.platform}
          sizes="48px"
          className="w-12 rounded-[4px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Heading className="font-display text-lg leading-tight font-bold break-words">{entry.game.title}</Heading>
          <time className="font-label text-[11px] text-muted" dateTime={review.updated_at}>
            {formatPartialDate({ date: review.updated_at.slice(0, 10), precision: "day" }).toUpperCase()}
          </time>
        </div>
        {entry.rating !== null && (
          <p className="shrink-0 font-label text-sm font-bold">
            <span className="sr-only">Nota </span>
            {String(entry.rating).replace(".", ",")}/10
          </p>
        )}
      </header>
      <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{review.body}</p>
    </article>
  );
}
