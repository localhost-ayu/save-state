import { describe, expect, it } from "vitest";
import {
  aggregateWrapped,
  availableWrappedYear,
  isWrappedOpen,
  isWrappedPreview,
  isWrappedYearAvailable,
  topFive,
  wrappedYear,
  type WrappedEntryRow,
  type WrappedGame,
  type WrappedInput,
  type WrappedPlaythrough,
} from "./lib";

describe("wrappedYear", () => {
  it.each([
    ["2026-11-30T15:00:00Z", null],
    ["2026-12-01T03:00:00Z", 2026],
    ["2026-12-31T23:00:00Z", 2026],
    ["2027-01-03T12:00:00Z", 2026],
    ["2027-01-04T12:00:00Z", null],
    ["2026-07-15T12:00:00Z", null],
  ])("at %s is %s", (now, year) => {
    expect(wrappedYear(new Date(now))).toBe(year);
    expect(isWrappedOpen(new Date(now))).toBe(year !== null);
  });

  it("follows the São Paulo calendar, not UTC", () => {
    expect(wrappedYear(new Date("2026-12-01T02:59:00Z"))).toBeNull();
    expect(wrappedYear(new Date("2026-12-01T03:00:00Z"))).toBe(2026);
    expect(wrappedYear(new Date("2027-01-01T01:00:00Z"))).toBe(2026);
    expect(wrappedYear(new Date("2027-01-04T02:59:00Z"))).toBe(2026);
    expect(wrappedYear(new Date("2027-01-04T03:00:00Z"))).toBeNull();
  });
});

describe("isWrappedPreview", () => {
  it("only unlocks outside production", () => {
    expect(isWrappedPreview({ WRAPPED_PREVIEW: "1", NODE_ENV: "development" })).toBe(true);
    expect(isWrappedPreview({ WRAPPED_PREVIEW: "1", NODE_ENV: "test" })).toBe(true);
    expect(isWrappedPreview({ WRAPPED_PREVIEW: "1", NODE_ENV: "production" })).toBe(false);
    expect(isWrappedPreview({ NODE_ENV: "development" })).toBe(false);
  });
});

describe("isWrappedYearAvailable", () => {
  const december = new Date("2026-12-10T12:00:00Z");
  const july = new Date("2026-07-10T12:00:00Z");

  it("allows only the window year", () => {
    expect(isWrappedYearAvailable(2026, december, false)).toBe(true);
    expect(isWrappedYearAvailable(2025, december, false)).toBe(false);
    expect(isWrappedYearAvailable(2026, july, false)).toBe(false);
  });

  it("allows the current and past years in preview", () => {
    expect(isWrappedYearAvailable(2026, july, true)).toBe(true);
    expect(isWrappedYearAvailable(2024, july, true)).toBe(true);
    expect(isWrappedYearAvailable(2027, july, true)).toBe(false);
  });

  it("picks the year to open", () => {
    expect(availableWrappedYear(new Date("2027-01-02T12:00:00Z"), false)).toBe(2026);
    expect(availableWrappedYear(july, false)).toBeNull();
    expect(availableWrappedYear(july, true)).toBe(2026);
  });
});

type Run = Partial<WrappedPlaythrough>;

function run(overrides: Run): WrappedPlaythrough {
  return {
    started_on: null,
    started_precision: "day",
    finished_on: null,
    finished_precision: "day",
    outcome: null,
    hours: null,
    ...overrides,
  };
}

function entry(id: string, overrides: Partial<WrappedEntryRow> = {}): WrappedEntryRow {
  return {
    id,
    status: "backlog",
    status_changed_at: "2020-01-01T00:00:00Z",
    platform: null,
    rating: null,
    is_platinum: false,
    custom_cover_path: null,
    game: { title: id, cover_url: `https://img/${id}.jpg`, genres: [] },
    playthroughs: [],
    review: null,
    ...overrides,
  };
}

function aggregate(entries: WrappedEntryRow[], overrides: Partial<WrappedInput> = {}) {
  return aggregateWrapped({
    year: 2026,
    entries,
    picks: null,
    cover: "custom",
    visibility: "private",
    today: "2026-12-10",
    ...overrides,
  });
}

const completed = (started_on: string | null, finished_on: string, hours: number | null = null) =>
  run({ started_on, finished_on, outcome: "completed", hours });

describe("aggregateWrapped", () => {
  it("is empty without playthroughs in the year", () => {
    const wrapped = aggregate([
      entry("old", { status: "completed", playthroughs: [completed("2024-01-01", "2024-02-01", 10)] }),
      entry("backlog"),
    ]);
    expect(wrapped.isEmpty).toBe(true);
    expect(wrapped.hours).toBe(0);
    expect(wrapped.hoursByMonth).toEqual(Array(12).fill(0));
    expect(wrapped.topFive).toEqual([]);
    expect(wrapped.longest).toBeNull();
    expect(wrapped.topPlatform).toBeNull();
    expect(wrapped.firstFinished).toBeNull();
  });

  it("counts hours from runs closed in the year plus ongoing runs started in it", () => {
    const wrapped = aggregate([
      entry("finished", { playthroughs: [completed("2025-11-01", "2026-02-10", 30)] }),
      entry("dropped", {
        playthroughs: [run({ started_on: "2026-03-01", finished_on: "2026-03-05", outcome: "dropped", hours: 4 })],
      }),
      entry("ongoing", { status: "playing", playthroughs: [run({ started_on: "2026-11-01", hours: 6 })] }),
      entry("carried", { status: "playing", playthroughs: [run({ started_on: "2025-06-01", hours: 50 })] }),
      entry("next", { playthroughs: [completed("2026-12-20", "2027-01-02", 9)] }),
    ]);
    expect(wrapped.hours).toBe(40);
    expect(wrapped.counts).toEqual({ played: 5, started: 3, finished: 1, dropped: 1, platinums: 0 });
  });

  it("spreads hours over the months each run covers in the year", () => {
    const wrapped = aggregate([
      entry("a", { playthroughs: [completed("2026-01-01", "2026-02-28", 59)] }),
      entry("b", { playthroughs: [completed("2025-12-01", "2026-03-15", 10)] }),
      entry("c", { playthroughs: [run({ started_on: "2026-12-01", hours: 10 })] }),
    ]);
    expect(wrapped.hoursByMonth[0]).toBeCloseTo(31 + (10 * 31) / 74);
    expect(wrapped.hoursByMonth[1]).toBeCloseTo(28 + (10 * 28) / 74);
    expect(wrapped.hoursByMonth[2]).toBeCloseTo((10 * 15) / 74);
    expect(wrapped.hoursByMonth[11]).toBeCloseTo(10);
    expect(wrapped.hoursByMonth.reduce((sum, hours) => sum + hours, 0)).toBeCloseTo(wrapped.hours);
  });

  it("spreads month-precision finishes across that month", () => {
    const wrapped = aggregate([
      entry("a", {
        playthroughs: [
          run({ finished_on: "2026-06-01", finished_precision: "month", outcome: "completed", hours: 30 }),
        ],
      }),
    ]);
    expect(wrapped.hoursByMonth[5]).toBeCloseTo(30);
  });

  it("orders finishes and falls back to the status change date", () => {
    const wrapped = aggregate([
      entry("late", { playthroughs: [completed("2026-09-01", "2026-10-01")] }),
      entry("early", { playthroughs: [completed("2026-01-01", "2026-02-01")] }),
      entry("undated", { status: "completed", status_changed_at: "2026-05-05T12:00:00Z", is_platinum: true }),
      entry("old", { status: "completed", status_changed_at: "2025-05-05T12:00:00Z", is_platinum: true }),
    ]);
    expect(wrapped.finished.map((game) => game.id)).toEqual(["early", "undated", "late"]);
    expect(wrapped.firstFinished?.id).toBe("early");
    expect(wrapped.lastFinished?.id).toBe("late");
    expect(wrapped.counts.platinums).toBe(1);
  });

  it("falls back to the status change when no completed run is dated, even after a dropped run", () => {
    const wrapped = aggregate([
      entry("retried", {
        status: "completed",
        status_changed_at: "2026-08-10T12:00:00Z",
        playthroughs: [run({ started_on: "2025-01-01", finished_on: "2025-03-01", outcome: "dropped" })],
      }),
      entry("finished-before", {
        status: "completed",
        status_changed_at: "2026-08-10T12:00:00Z",
        playthroughs: [completed("2025-01-01", "2025-03-01")],
      }),
    ]);
    expect(wrapped.finished.map((game) => game.id)).toEqual(["retried"]);
    expect(wrapped.finished[0].finishedOn).toBe("2026-08-10");
  });

  it("dates the first start in the year, ignoring year-only starts", () => {
    const wrapped = aggregate([
      entry("a", { playthroughs: [run({ started_on: "2026-07-01" }), run({ started_on: "2026-04-12" })] }),
      entry("b", { playthroughs: [run({ started_on: "2026-01-01", started_precision: "year" })] }),
    ]);
    const startedOn = Object.fromEntries(wrapped.played.map((game) => [game.id, game.startedOn]));
    expect(startedOn).toEqual({ a: "2026-04-12", b: null });
  });

  it("picks the longest, highest rated and favorite platform and genre", () => {
    const wrapped = aggregate([
      entry("a", {
        platform: "PS5",
        rating: 8,
        game: { title: "a", cover_url: null, genres: ["RPG"] },
        playthroughs: [completed("2026-01-01", "2026-02-01", 80)],
      }),
      entry("b", {
        platform: "Switch",
        rating: 9.5,
        game: { title: "b", cover_url: null, genres: ["RPG", "Platform"] },
        playthroughs: [completed("2026-03-01", "2026-03-10", 10)],
      }),
      entry("c", {
        platform: "Switch",
        rating: 9.5,
        game: { title: "c", cover_url: null, genres: ["Platform"] },
        playthroughs: [completed("2026-04-01", "2026-04-10", 20)],
      }),
    ]);
    expect(wrapped.longest?.id).toBe("a");
    expect(wrapped.highestRated?.id).toBe("c");
    expect(wrapped.topPlatform).toEqual({ name: "Switch", games: 2, hours: 30 });
    expect(wrapped.topGenre).toEqual({ name: "RPG", games: 2, hours: 90 });
  });

  it("hides private reviews in the public version and keeps only reviews written in the year", () => {
    const entries = [
      entry("public", { review: { body: "great", is_private: false, created_at: "2026-03-01T12:00:00Z" } }),
      entry("private", { review: { body: "secret", is_private: true, created_at: "2026-04-01T12:00:00Z" } }),
      entry("new-year-sp", { review: { body: "late", is_private: false, created_at: "2027-01-01T02:00:00Z" } }),
      entry("old", { review: { body: "old", is_private: false, created_at: "2025-06-01T12:00:00Z" } }),
    ];
    expect(aggregate(entries).reviews.map((review) => review.body)).toEqual(["great", "secret", "late"]);
    expect(aggregate(entries, { visibility: "public" }).reviews.map((review) => review.body)).toEqual([
      "great",
      "late",
    ]);
  });

  it("keeps the played list out of the public version", () => {
    const entries = [entry("played", { playthroughs: [completed("2026-03-01", "2026-04-01", 10)] })];
    expect(aggregate(entries).played.map((game) => game.id)).toEqual(["played"]);
    expect(aggregate(entries, { visibility: "public" }).played).toEqual([]);
  });

  it("uses the original cover when preferred", () => {
    const entries = [
      entry("a", { custom_cover_path: "u/covers/a.webp", playthroughs: [completed("2026-01-01", "2026-01-02")] }),
    ];
    expect(aggregate(entries).topFive[0].customCoverPath).toBe("u/covers/a.webp");
    expect(aggregate(entries, { cover: "original" }).topFive[0].customCoverPath).toBeNull();
  });
});

describe("topFive", () => {
  const game = (id: string, rating: number | null, hours: number): WrappedGame => ({
    id,
    title: id,
    coverUrl: null,
    customCoverPath: null,
    platform: null,
    rating,
    isPlatinum: false,
    hours,
    finishedOn: null,
    startedOn: null,
  });
  const games = [
    game("a", 7, 10),
    game("b", 9, 5),
    game("c", 9, 20),
    game("d", null, 99),
    game("e", 8, 1),
    game("f", 6, 3),
  ];

  it("ranks by rating, then hours, unrated last", () => {
    expect(topFive(games, null)).toEqual({
      games: [games[2], games[1], games[4], games[0], games[5]],
      customized: false,
    });
  });

  it("puts picks first and fills the rest by default order", () => {
    expect(topFive(games, ["d", "a"]).games.map((item) => item.id)).toEqual(["d", "a", "c", "b", "e"]);
    expect(topFive(games, ["d", "a"]).customized).toBe(true);
  });

  it("ignores picks that no longer exist", () => {
    expect(topFive(games, ["gone", "f", "f"]).games.map((item) => item.id)).toEqual(["f", "c", "b", "e", "a"]);
    expect(topFive(games, ["gone"]).customized).toBe(false);
  });
});
