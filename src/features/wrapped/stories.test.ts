import { describe, expect, it } from "vitest";
import { storyStep } from "./stories";

describe("storyStep", () => {
  const start = { index: 0, paused: false };

  it("moves forward and back inside the bounds", () => {
    expect(storyStep(start, { type: "prev" }, 3)).toEqual(start);
    const second = storyStep(start, { type: "next" }, 3);
    expect(second.index).toBe(1);
    expect(storyStep(second, { type: "prev" }, 3).index).toBe(0);
    expect(storyStep({ index: 2, paused: false }, { type: "next" }, 3).index).toBe(2);
  });

  it("jumps to a clamped slide", () => {
    expect(storyStep(start, { type: "go", index: 9 }, 3).index).toBe(2);
    expect(storyStep({ index: 2, paused: false }, { type: "go", index: -1 }, 3).index).toBe(0);
  });

  it("toggles pause and keeps it while navigating", () => {
    const paused = storyStep(start, { type: "toggle" }, 3);
    expect(paused.paused).toBe(true);
    expect(storyStep(paused, { type: "next" }, 3)).toEqual({ index: 1, paused: true });
    expect(storyStep(paused, { type: "toggle" }, 3).paused).toBe(false);
  });
});
