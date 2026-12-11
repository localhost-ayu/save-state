import { describe, expect, it } from "vitest";
import { afterCursor, countByFilter, cursorSchema, encodeCursor, escapeLike } from "./pagination";

const id = "0b6f1c1e-6a52-4d8b-9a55-3f1f2f9a7c10";

describe("escapeLike", () => {
  it("escapes like wildcards and the escape character", () => {
    expect(escapeLike("100% _real_ c:\\games")).toBe("100\\% \\_real\\_ c:\\\\games");
  });

  it("drops asterisks, which postgrest reads as wildcards", () => {
    expect(escapeLike("Q*bert*")).toBe("Qbert");
  });

  it("keeps plain terms untouched", () => {
    expect(escapeLike("Zelda: Breath")).toBe("Zelda: Breath");
    expect(escapeLike("")).toBe("");
  });
});

describe("cursor", () => {
  it("round-trips a postgres timestamp with microseconds", () => {
    const cursor = encodeCursor({ updated_at: "2026-12-10T02:59:59.123456+00:00", id });
    expect(cursorSchema.parse(cursor)).toEqual({ updatedAt: "2026-12-10T02:59:59.123456+00:00", id });
  });

  it("accepts non-utc offsets", () => {
    expect(cursorSchema.safeParse(`2026-12-09T23:59:59-03:00|${id}`).success).toBe(true);
  });

  it.each([
    "",
    "garbage",
    `2026-12-10|${id}`,
    "2026-12-10T00:00:00+00:00|not-a-uuid",
    `2026-12-10T00:00:00+00:00|${id}|extra`,
    `2026-12-10T00:00:00+00:00),id.gt.0|${id}`,
    `"2026-12-10T00:00:00+00:00"|${id}`,
  ])("rejects %j", (value) => {
    expect(cursorSchema.safeParse(value).success).toBe(false);
  });

  it("builds a keyset filter with quoted timestamps", () => {
    expect(afterCursor({ updatedAt: "2026-12-10T00:00:00.5+00:00", id })).toBe(
      `updated_at.lt."2026-12-10T00:00:00.5+00:00",and(updated_at.eq."2026-12-10T00:00:00.5+00:00",id.lt.${id})`,
    );
  });

  it("uses a custom tie-breaker column", () => {
    expect(afterCursor({ updatedAt: "2026-12-10T00:00:00+00:00", id }, "library_entry_id")).toBe(
      `updated_at.lt."2026-12-10T00:00:00+00:00",and(updated_at.eq."2026-12-10T00:00:00+00:00",library_entry_id.lt.${id})`,
    );
  });
});

describe("countByFilter", () => {
  it("counts every status, platinum and total", () => {
    expect(
      countByFilter([
        { status: "completed", is_platinum: true },
        { status: "completed", is_platinum: false },
        { status: "playing", is_platinum: false },
      ]),
    ).toEqual({ all: 3, platinum: 1, backlog: 0, playing: 1, paused: 0, shelved: 0, dropped: 0, completed: 2 });
  });

  it("returns zeros for an empty library", () => {
    expect(countByFilter([])).toEqual({
      all: 0,
      platinum: 0,
      backlog: 0,
      playing: 0,
      paused: 0,
      shelved: 0,
      dropped: 0,
      completed: 0,
    });
  });
});
