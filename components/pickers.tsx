"use client";

import { useMemo } from "react";
import { MODELS, OUTPUT_FORMATS, LANGUAGES, type ModelInfo } from "@/lib/catalog";
import { Select } from "./ui";

export function ModelPicker({
  family,
  value,
  onChange,
  includeDeprecated = false,
}: {
  family: ModelInfo["family"];
  value: string;
  onChange: (id: string) => void;
  includeDeprecated?: boolean;
}) {
  const options = useMemo(
    () =>
      MODELS.filter((m) => m.family === family && (includeDeprecated || m.badge !== "deprecated")).map((m) => ({
        value: m.id,
        label: `${m.name}${m.latency ? ` · ${m.latency}` : ""}`,
      })),
    [family, includeDeprecated],
  );
  const info = MODELS.find((m) => m.id === value);
  return (
    <div>
      <span className="nx-label">Model</span>
      <Select value={value} onChange={onChange} options={options} />
      {info ? (
        <p className="mt-1.5 text-xs text-fg-faint">
          {info.blurb}
          {info.charLimit ? ` · ${info.charLimit.toLocaleString()} char limit` : ""}
        </p>
      ) : null}
    </div>
  );
}

export function OutputFormatPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const groups = useMemo(() => {
    const byGroup = new Map<string, { value: string; label: string }[]>();
    for (const f of OUTPUT_FORMATS) {
      if (!byGroup.has(f.group)) byGroup.set(f.group, []);
      byGroup.get(f.group)!.push({ value: f.id, label: f.label });
    }
    return [...byGroup.entries()].map(([label, options]) => ({ label, options }));
  }, []);
  return (
    <div>
      <span className="nx-label">Output format</span>
      <Select value={value} onChange={onChange} groups={groups} />
    </div>
  );
}

export function LanguagePicker({
  value,
  onChange,
  label = "Language",
  autoLabel = "Auto-detect",
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  autoLabel?: string;
}) {
  return (
    <div>
      <span className="nx-label">{label}</span>
      <Select
        value={value}
        onChange={onChange}
        placeholder={autoLabel}
        options={LANGUAGES.map((l) => ({ value: l.code, label: `${l.name} (${l.code})` }))}
      />
    </div>
  );
}
