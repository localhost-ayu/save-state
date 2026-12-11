import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { JournalSection } from "@/features/journal/components/journal-section";
import { ReviewEditor } from "@/features/journal/components/review-editor";
import { CoverEditor } from "@/features/library/components/cover-editor";
import { EntryEditor } from "@/features/library/components/entry-editor";
import { GameDetailSkeleton } from "@/features/library/components/skeletons";
import { getEntryDetail } from "@/features/library/queries";
import { PlaythroughSection } from "@/features/playthroughs/components/playthrough-section";
import { RetroProgress } from "@/features/retro/components/retro-progress";
import { getRetroProgress } from "@/features/retro/queries";
import { ScreenshotSection } from "@/features/screenshots/components/screenshot-section";
import { isRetroAvailable } from "@/lib/integrations/retroachievements/client";
import { todayIso } from "@/lib/dates";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Jogo" };

function Panel({ children }: { children: ReactNode }) {
  return <div className="rounded-card surface p-5 text-text">{children}</div>;
}

async function GameDetail({ params }: PageProps<"/games/[id]">) {
  const { id } = await params;
  const [entry, retro] = await Promise.all([getEntryDetail(id), isRetroAvailable() ? getRetroProgress(id) : null]);
  if (!entry) notFound();

  const { game } = entry;

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4">
        <CoverEditor
          entryId={entry.id}
          title={game.title}
          coverUrl={game.cover_url}
          customCoverPath={entry.custom_cover_path}
        />
      </aside>

      <div className="flex min-w-0 stagger flex-col gap-5">
        <Panel>
          <header className="flex flex-col gap-1">
            <Link
              href="/library"
              transitionTypes={["nav-back"]}
              className="-ml-2 inline-flex min-h-11 items-center self-start rounded-control px-2 font-label text-xs tracking-[0.08em] text-muted uppercase hover:text-text"
            >
              ← Memory Card
            </Link>
            <h1 className="font-display text-3xl font-bold">{game.title}</h1>
            <p className="text-sm text-muted">
              {[game.release_date?.slice(0, 4), game.franchise, game.genres.slice(0, 3).join(", ")]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {game.summary && <p className="mt-2 line-clamp-4 max-w-prose text-sm text-muted">{game.summary}</p>}
          </header>
        </Panel>
        <Panel>
          <EntryEditor entry={entry} />
        </Panel>
        {retro && (
          <Panel>
            <RetroProgress entryId={entry.id} progress={retro} isPlatinum={entry.is_platinum} />
          </Panel>
        )}
        <Panel>
          <PlaythroughSection entryId={entry.id} playthroughs={entry.playthroughs} steamMinutes={entry.steam_minutes} />
        </Panel>
        <Panel>
          <ReviewEditor entryId={entry.id} review={entry.review} />
        </Panel>
        <Panel>
          <ScreenshotSection
            entryId={entry.id}
            screenshots={entry.screenshots}
            journalEntries={entry.journal_entries}
          />
        </Panel>
        <Panel>
          <JournalSection
            entryId={entry.id}
            entries={entry.journal_entries}
            screenshots={entry.screenshots}
            today={todayIso()}
          />
        </Panel>
      </div>
    </div>
  );
}

export default function GamePage(props: PageProps<"/games/[id]">) {
  return (
    <Page>
      <Suspense fallback={<GameDetailSkeleton />}>
        <GameDetail {...props} />
      </Suspense>
    </Page>
  );
}
