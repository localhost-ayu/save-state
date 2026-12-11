import { describe, expect, it } from "vitest";
import { MAX_BATCH_SIZE } from "./lib";
import { galleryFiltersSchema, parseGalleryFilters, updateScreenshotsSchema } from "./schemas";

const id = "0b6f1c1e-6a52-4d8b-9a55-3f1f2f9a7c10";

describe("updateScreenshotsSchema", () => {
  it("accepts a partial patch", () => {
    expect(updateScreenshotsSchema.parse({ ids: [id], showOnProfile: true })).toEqual({
      ids: [id],
      showOnProfile: true,
    });
  });

  it("trims captions and keeps null to clear them", () => {
    expect(updateScreenshotsSchema.parse({ ids: [id], caption: "  boss fight " }).caption).toBe("boss fight");
    expect(updateScreenshotsSchema.parse({ ids: [id], caption: null }).caption).toBeNull();
  });

  it.each([
    { ids: [id] },
    { ids: [], isPrivate: true },
    { ids: ["not-a-uuid"], isPrivate: true },
    { ids: Array.from({ length: MAX_BATCH_SIZE + 1 }, () => id), isPrivate: true },
  ])("rejects %#", (input) => {
    expect(updateScreenshotsSchema.safeParse(input).success).toBe(false);
  });
});

describe("galleryFiltersSchema", () => {
  it("coerces the year from search params", () => {
    expect(galleryFiltersSchema.parse({ entryId: id, year: "2026" })).toEqual({ entryId: id, year: 2026 });
  });

  it("allows no filters", () => {
    expect(galleryFiltersSchema.parse({})).toEqual({});
  });

  it.each([{ year: "abc" }, { year: "26" }, { entryId: "1" }])("rejects %j", (input) => {
    expect(galleryFiltersSchema.safeParse(input).success).toBe(false);
  });
});

describe("parseGalleryFilters", () => {
  it("ignores the empty values a filter form submits", () => {
    expect(parseGalleryFilters({ game: "", year: "2026" })).toEqual({ year: 2026 });
    expect(parseGalleryFilters({ game: id, year: "" })).toEqual({ entryId: id });
  });

  it("drops invalid filters", () => {
    expect(parseGalleryFilters({ game: "1", year: ["2025", "2026"] })).toEqual({});
  });
});
