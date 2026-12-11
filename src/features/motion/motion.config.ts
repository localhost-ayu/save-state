import { z } from "zod";

export const MOTION_STORAGE_KEY = "save-state:motion";

export const MOTION_EFFECTS = {
  stagger: "Entrada em sequência",
  shared: "Capa viaja entre telas",
  slides: "Páginas deslizam",
  squash: "Achatar ao tocar e pousar",
  countUp: "Números rolando",
  reveal: "Revelar ao rolar",
} as const;

export type MotionEffect = keyof typeof MOTION_EFFECTS;

export type Spring = { stiffness: number; damping: number; mass: number };

export type MotionPreset = "off" | "subtle" | "default" | "playful";

export type MotionSettings = {
  preset: MotionPreset | "custom";
  intensity: number;
  speed: number;
  spring: Spring;
  disabled: MotionEffect[];
};

const BASE = { disabled: [] } satisfies Partial<MotionSettings>;

export const MOTION_PRESETS: Record<MotionPreset, MotionSettings> = {
  off: { ...BASE, preset: "off", intensity: 0, speed: 1, spring: { stiffness: 320, damping: 28, mass: 1 } },
  subtle: { ...BASE, preset: "subtle", intensity: 40, speed: 1.2, spring: { stiffness: 520, damping: 38, mass: 0.8 } },
  default: { ...BASE, preset: "default", intensity: 100, speed: 1, spring: { stiffness: 320, damping: 22, mass: 1 } },
  playful: { ...BASE, preset: "playful", intensity: 100, speed: 0.9, spring: { stiffness: 260, damping: 12, mass: 1 } },
};

export const PRESET_LABELS: Record<MotionPreset, string> = {
  off: "Desligado",
  subtle: "Sutil",
  default: "Padrão",
  playful: "Divertido",
};

export const SPEED_RANGE = { min: 0.25, max: 2 } as const;

export const SPRING_FIELDS: { key: keyof Spring; label: string; min: number; max: number; step: number }[] = [
  { key: "stiffness", label: "Rigidez", min: 60, max: 800, step: 10 },
  { key: "damping", label: "Amortecimento", min: 5, max: 60, step: 1 },
  { key: "mass", label: "Massa", min: 0.5, max: 3, step: 0.1 },
];

const fallback = MOTION_PRESETS.default;

function springField(key: keyof Spring) {
  const field = SPRING_FIELDS.find((f) => f.key === key)!;
  return z.number().min(field.min).max(field.max).catch(fallback.spring[key]);
}

const motionSchema = z.object({
  preset: z.enum(["off", "subtle", "default", "playful", "custom"]).catch(fallback.preset),
  intensity: z.number().min(0).max(100).catch(fallback.intensity),
  speed: z.number().min(SPEED_RANGE.min).max(SPEED_RANGE.max).catch(fallback.speed),
  spring: z
    .object({ stiffness: springField("stiffness"), damping: springField("damping"), mass: springField("mass") })
    .catch(fallback.spring),
  disabled: z
    .array(z.unknown())
    .transform((list) =>
      list.filter(
        (effect): effect is MotionEffect => typeof effect === "string" && Object.hasOwn(MOTION_EFFECTS, effect),
      ),
    )
    .catch([]),
});

export function parseMotion(raw: string | null): MotionSettings | null {
  if (!raw) return null;
  try {
    return motionSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function prefersReducedMotion() {
  const { motion } = document.documentElement.dataset;
  return motion === "off" || (motion !== "on" && matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/** Writes the settings onto <html>. Self-contained on purpose: it is also inlined as the pre-paint boot script. */
export function applyMotion(settings: MotionSettings | null) {
  const root = document.documentElement;
  if (!settings) {
    delete root.dataset.motion;
    delete root.dataset.motionSkip;
    root.style.removeProperty("--motion-speed");
    root.style.removeProperty("--motion-intensity");
    root.style.removeProperty("--ease-spring");
    return;
  }
  const speed = Number(settings.speed) > 0 ? Number(settings.speed) : 1;
  const intensity = Number(settings.intensity) >= 0 ? Math.min(Number(settings.intensity), 100) : 100;
  root.dataset.motion = intensity > 0 ? "on" : "off";
  root.dataset.motionSkip = (Array.isArray(settings.disabled) ? settings.disabled : []).join(" ");
  root.style.setProperty("--motion-speed", String(speed));
  root.style.setProperty("--motion-intensity", String(intensity / 100));

  const { stiffness = 320, damping = 22, mass = 1 } = settings.spring ?? {};
  const dt = 1 / 240;
  const points = [0];
  let x = 0;
  let v = 0;
  let t = 0;
  while (t < 4 && (t < 0.1 || Math.abs(1 - x) > 0.001 || Math.abs(v) > 0.01)) {
    v += ((stiffness * (1 - x) - damping * v) / mass) * dt;
    x += v * dt;
    t += dt;
    points.push(x);
  }
  const step = Math.max(1, Math.round(points.length / 48));
  const samples = points.filter((_, i) => i % step === 0).map((p) => Math.round(p * 1000) / 1000);
  const easing = `linear(${[...samples, 1].join(", ")})`;
  if (CSS.supports("transition-timing-function", easing)) root.style.setProperty("--ease-spring", easing);
}

export const MOTION_BOOT_SCRIPT = `try{(${applyMotion.toString()})(JSON.parse(localStorage.getItem(${JSON.stringify(MOTION_STORAGE_KEY)})))}catch(e){}`;
