import { BoardSkeleton } from "@/features/library/components/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold">Kanban</h1>
      <BoardSkeleton />
    </div>
  );
}
