"use client";

import { Slider, Toggle } from "./ui";
import { VOICE_PRESETS } from "@/lib/catalog";

export interface VoiceSettingsValue {
  stability: number;
  similarity_boost: number;
  style: number;
  use_speaker_boost: boolean;
  speed: number;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettingsValue = {
  stability: 0.5,
  similarity_boost: 0.75,
  style: 0,
  use_speaker_boost: true,
  speed: 1,
};

export function VoiceSettingsPanel({
  value,
  onChange,
  showSpeed = true,
}: {
  value: VoiceSettingsValue;
  onChange: (v: VoiceSettingsValue) => void;
  showSpeed?: boolean;
}) {
  const set = <K extends keyof VoiceSettingsValue>(key: K, v: VoiceSettingsValue[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(VOICE_PRESETS) as (keyof typeof VOICE_PRESETS)[]).map((preset) => (
          <button
            key={preset}
            type="button"
            className="nx-chip capitalize hover:border-line-strong"
            onClick={() => onChange({ ...value, ...VOICE_PRESETS[preset] })}
          >
            {preset}
          </button>
        ))}
        <button
          type="button"
          className="nx-chip hover:border-line-strong"
          onClick={() => onChange(DEFAULT_VOICE_SETTINGS)}
        >
          Reset
        </button>
      </div>

      <Slider
        label="Stability"
        value={value.stability}
        onChange={(v) => set("stability", v)}
        hint="Lower is more expressive and variable, higher is more consistent."
      />
      <Slider
        label="Similarity"
        value={value.similarity_boost}
        onChange={(v) => set("similarity_boost", v)}
        hint="How closely the output tracks the original voice."
      />
      <Slider
        label="Style exaggeration"
        value={value.style}
        onChange={(v) => set("style", v)}
        hint="Amplifies the speaker's style. Costs latency above 0."
      />
      {showSpeed ? (
        <Slider
          label="Speed"
          value={value.speed}
          min={0.7}
          max={1.2}
          step={0.01}
          onChange={(v) => set("speed", v)}
          hint="0.7 is slowest, 1.2 is fastest."
          format={(v) => `${v.toFixed(2)}×`}
        />
      ) : null}
      <Toggle
        label="Speaker boost"
        checked={value.use_speaker_boost}
        onChange={(v) => set("use_speaker_boost", v)}
        hint="Improves similarity at a small latency cost."
      />
    </div>
  );
}
