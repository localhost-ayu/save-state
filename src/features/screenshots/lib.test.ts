import { describe, expect, it } from "vitest";
import { todayIso } from "@/lib/dates";
import {
  afterGalleryCursor,
  encodeGalleryCursor,
  galleryCursorSchema,
  galleryFacets,
  profileCarousel,
  yearRange,
} from "./lib";

const id = "0b6f1c1e-6a52-4d8b-9a55-3f1f2f9a7c10";

describe("gallery cursor", () => {
  it("round-trips a postgres timestamp with microseconds", () => {
    const cursor = encodeGalleryCursor({ created_at: "2026-12-11T02:59:59.123456+00:00", id });
    expect(galleryCursorSchema.parse(cursor)).toEqual({ createdAt: "2026-12-11T02:59:59.123456+00:00", id });
  });

  it.each([
    "",
    `2026-12-11|${id}`,
    "2026-12-11T00:00:00+00:00|not-a-uuid",
    `2026-12-11T00:00:00+00:00|${id}|extra`,
    `2026-12-11T00:00:00+00:00),id.gt.0|${id}`,
  ])("rejects %j", (value) => {
    expect(galleryCursorSchema.safeParse(value).success).toBe(false);
  });

  it("builds a keyset filter on created_at and id", () => {
    expect(afterGalleryCursor({ createdAt: "2026-12-11T00:00:00+00:00", id })).toBe(
      `created_at.lt."2026-12-11T00:00:00+00:00",and(created_at.eq."2026-12-11T00:00:00+00:00",id.lt.${id})`,
    );
  });
});

describe("yearRange", () => {
  it("starts and ends the year at midnight in São Paulo", () => {
    const { from, to } = yearRange(2026);
    expect(todayIso(new Date(from))).toBe("2026-01-01");
    expect(todayIso(new Date(Date.parse(from) - 1))).toBe("2025-12-31");
    expect(todayIso(new Date(to))).toBe("2027-01-01");
    expect(todayIso(new Date(Date.parse(to) - 1))).toBe("2026-12-31");
  });
});

describe("profileCarousel", () => {
  it("keeps only the screenshots marked for the profile", () => {
    const shots = [
      { id: "a", show_on_profile: true },
      { id: "b", show_on_profile: false },
      { id: "c", show_on_profile: true },
    ];
    expect(profileCarousel(shots).map((shot) => shot.id)).toEqual(["a", "c"]);
  });

  it("falls back to every screenshot when none is marked", () => {
    const shots = [
      { id: "a", show_on_profile: false },
      { id: "b", show_on_profile: false },
    ];
    expect(profileCarousel(shots)).toEqual(shots);
  });

  it("returns an empty list for no screenshots", () => {
    expect(profileCarousel([])).toEqual([]);
  });
});

describe("galleryFacets", () => {
  const shot = (created_at: string, entryId: string, title: string) => ({
    created_at,
    entry: { id: entryId, game: { title } },
  });

  it("counts games by title and lists years newest first in São Paulo time", () => {
    expect(
      galleryFacets([
        shot("2027-01-01T02:00:00+00:00", "e2", "Zelda"),
        shot("2026-06-01T12:00:00+00:00", "e1", "Celeste"),
        shot("2026-03-01T12:00:00+00:00", "e2", "Zelda"),
        shot("2025-12-31T12:00:00+00:00", "e3", "Éclair"),
      ]),
    ).toEqual({
      total: 4,
      games: [
        { id: "e1", title: "Celeste", count: 1 },
        { id: "e3", title: "Éclair", count: 1 },
        { id: "e2", title: "Zelda", count: 2 },
      ],
      years: [2026, 2025],
    });
  });

  it("is empty without screenshots", () => {
    expect(galleryFacets([])).toEqual({ total: 0, games: [], years: [] });
  });
});
