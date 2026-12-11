"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  MOTION_EFFECTS,
  MOTION_PRESETS,
  PRESET_LABELS,
  SPEED_RANGE,
  type MotionEffect,
  type MotionPreset,
  type MotionSettings,
  type Spring,
} from "../motion.config";
import { useMotion } from "../use-motion";

const SPRING_FIELDS: { key: keyof Spring; label: string; min: number; max: number; step: number }[] = [
  { key: "stiffness", label: "Rigidez", min: 60, max: 800, step: 10 },
  { key: "damping", label: "Amortecimento", min: 5, max: 60, step: 1 },
  { key: "mass", label: "Massa", min: 0.5, max: 3, step: 0.1 },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card surface p-5 text-text">
      <h2 className="font-label text-xs tracking-[0.08em] text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Range(props: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="flex items-baseline justify-between gap-2">
        {props.label}
        <span className="font-label text-xs text-muted">{props.display}</span>
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
        className="h-11 accent-[var(--accent)]"
      />
    </label>
  );
}

function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-[var(--accent)]"
      />
      {children}
    </label>
  );
}

export function MotionForm() {
  const { settings, isCustomized, update, reset } = useMotion();
  const [moved, setMoved] = useState(false);

  const change = (patch: Partial<MotionSettings>) => update({ ...settings, preset: "custom", ...patch });
  const toggleEffect = (effect: MotionEffect, on: boolean) =>
    change({ disabled: on ? settings.disabled.filter((e) => e !== effect) : [...settings.disabled, effect] });

  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="Nível de movimento" className="flex flex-wrap gap-2">
        {(Object.keys(MOTION_PRESETS) as MotionPreset[]).map((preset) => (
          <button
            key={preset}
            type="button"
            role="radio"
            aria-checked={settings.preset === preset}
            onClick={() => update(MOTION_PRESETS[preset])}
            className={cn(
              "min-h-11 press rounded-pill border px-5 text-sm font-semibold transition",
              settings.preset === preset
                ? "border-transparent bg-accent-fill text-accent-fill-contrast"
                : "border-border surface text-text hover:bg-surface-raised",
            )}
          >
            {PRESET_LABELS[preset]}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Section title="Geral">
          <Range
            label="Intensidade"
            value={settings.intensity}
            display={`${settings.intensity}%`}
            min={0}
            max={100}
            step={5}
            onChange={(intensity) => change({ intensity })}
          />
          <Range
            label="Velocidade"
            value={settings.speed}
            display={`${settings.speed.toFixed(2)}×`}
            min={SPEED_RANGE.min}
            max={SPEED_RANGE.max}
            step={0.05}
            onChange={(speed) => change({ speed })}
          />
          <Toggle
            checked={settings.haptics}
            onChange={(haptics) => {
              if (haptics) navigator.vibrate?.(12);
              change({ haptics });
            }}
          >
            Vibração ao tocar
          </Toggle>
          <Toggle checked={settings.sounds} onChange={(sounds) => change({ sounds })}>
            Sons sutis
          </Toggle>
          <p className="text-sm text-muted">
            {isCustomized
              ? "Salvo neste aparelho."
              : "Seguindo o sistema: se ele pede menos movimento, começamos em Desligado."}
          </p>
          {isCustomized && (
            <Button variant="ghost" onClick={reset} className="self-start">
              Seguir o sistema
            </Button>
          )}
        </Section>

        <Section title="Efeitos">
          {(Object.keys(MOTION_EFFECTS) as MotionEffect[]).map((effect) => (
            <Toggle
              key={effect}
              checked={!settings.disabled.includes(effect)}
              onChange={(on) => toggleEffect(effect, on)}
            >
              {MOTION_EFFECTS[effect]}
            </Toggle>
          ))}
        </Section>

        <Section title="Mola">
          {SPRING_FIELDS.map((field) => (
            <Range
              key={field.key}
              label={field.label}
              value={settings.spring[field.key]}
              display={String(settings.spring[field.key])}
              min={field.min}
              max={field.max}
              step={field.step}
              onChange={(value) => change({ spring: { ...settings.spring, [field.key]: value } })}
            />
          ))}
          <div className="flex h-24 items-center rounded-control border border-dashed border-border-strong px-4">
            <div
              aria-hidden="true"
              className="size-12 rounded-control bg-accent-fill transition-transform duration-[calc(600*var(--ms))] ease-spring"
              style={{ transform: moved ? "translateX(calc(10rem * var(--motion-intensity)))" : undefined }}
            />
          </div>
          <Button variant="secondary" onClick={() => setMoved((m) => !m)}>
            Testar mola
          </Button>
        </Section>
      </div>
    </div>
  );
}
