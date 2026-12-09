import { describe, expect, it } from "vitest";
import { availableWrappedYear, isWrappedOpen, isWrappedPreview, isWrappedYearAvailable, wrappedYear } from "./lib";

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
