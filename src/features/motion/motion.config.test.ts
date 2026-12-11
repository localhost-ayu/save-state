import { describe, expect, it } from "vitest";
import { MOTION_BOOT_SCRIPT, MOTION_PRESETS, MOTION_STORAGE_KEY, parseMotion } from "./motion.config";

describe("parseMotion", () => {
  it("returns null for missing or broken values", () => {
    expect(parseMotion(null)).toBeNull();
    expect(parseMotion("")).toBeNull();
    expect(parseMotion("{oops")).toBeNull();
  });

  it("fills gaps from the default preset and drops unknown effects", () => {
    const parsed = parseMotion(
      JSON.stringify({ intensity: 40, spring: { damping: 10 }, disabled: ["stagger", "nope"] }),
    );
    expect(parsed?.intensity).toBe(40);
    expect(parsed?.spring).toEqual({ ...MOTION_PRESETS.default.spring, damping: 10 });
    expect(parsed?.disabled).toEqual(["stagger"]);
  });

  it("falls back to the default preset for out-of-range or garbage fields", () => {
    const parsed = parseMotion(
      JSON.stringify({
        preset: "turbo",
        intensity: "abc",
        speed: 0,
        spring: { stiffness: 9999, damping: 30, mass: null },
        disabled: ["reveal", "confetti", "toString", 3],
      }),
    );
    const { preset, intensity, speed, spring } = MOTION_PRESETS.default;
    expect(parsed).toEqual({
      preset,
      intensity,
      speed,
      spring: { ...spring, damping: 30 },
      disabled: ["reveal"],
    });
    expect(parseMotion(JSON.stringify({ disabled: "stagger", spring: 1 }))).toEqual(MOTION_PRESETS.default);
  });
});

describe("MOTION_BOOT_SCRIPT", () => {
  function run(stored: unknown) {
    const props = new Map<string, string>();
    const root = {
      dataset: {} as Record<string, string>,
      style: { setProperty: (k: string, v: string) => props.set(k, v) },
    };
    const globals = {
      document: { documentElement: root },
      localStorage: { getItem: (key: string) => (key === MOTION_STORAGE_KEY ? JSON.stringify(stored) : null) },
      CSS: { supports: () => true },
    };
    new Function(...Object.keys(globals), MOTION_BOOT_SCRIPT)(...Object.values(globals));
    return { dataset: root.dataset, props };
  }

  it("runs on its own and writes the stored settings onto <html>", () => {
    const { dataset, props } = run({ ...MOTION_PRESETS.playful, disabled: ["confetti", "stagger"] });
    expect(dataset.motion).toBe("on");
    expect(dataset.motionSkip).toBe("confetti stagger");
    expect(props.get("--motion-speed")).toBe("0.9");
    expect(props.get("--ease-spring")).toMatch(/^linear\(0, .*, 1\)$/);
  });

  it("falls back to safe values when the stored settings are broken", () => {
    const { dataset, props } = run({ speed: 0, intensity: "abc", disabled: "stagger" });
    expect(props.get("--motion-speed")).toBe("1");
    expect(props.get("--motion-intensity")).toBe("1");
    expect(dataset.motion).toBe("on");
    expect(dataset.motionSkip).toBe("");
  });

  it("marks motion off at zero intensity", () => {
    expect(run(MOTION_PRESETS.off).dataset.motion).toBe("off");
  });

  it("overshoots for a bouncy spring and not for a stiff one", () => {
    const peak = (spring: object) =>
      Math.max(
        ...run({ ...MOTION_PRESETS.default, spring })
          .props.get("--ease-spring")!
          .slice(7, -1)
          .split(", ")
          .map(Number),
      );
    expect(peak({ stiffness: 260, damping: 12, mass: 1 })).toBeGreaterThan(1.05);
    expect(peak({ stiffness: 520, damping: 60, mass: 1 })).toBeLessThanOrEqual(1);
  });
});
