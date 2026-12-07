"use client";

import { useEffect, useMemo, useState } from "react";
import { apiGet, errorMessage } from "@/lib/client";
import { Spinner } from "./ui";

export interface Voice {
  voice_id: string;
  name: string;
  category?: string;
  description?: string | null;
  preview_url?: string | null;
  labels?: Record<string, string> | null;
  verified_languages?: { language: string; accent?: string }[];
  settings?: Record<string, number | boolean> | null;
}

let cache: Voice[] | null = null;

/** Shared voice list, fetched once per page load. */
export function useVoices() {
  const [voices, setVoices] = useState<Voice[]>(cache ?? []);
  const [loading, setLoading] = useState(cache === null);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ voices: Voice[] }>("/voices", { page_size: 100 });
      cache = data.voices ?? [];
      setVoices(cache);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (cache === null) void reload();
  }, []);

  return { voices, loading, error, reload, invalidate: () => (cache = null) };
}

export function VoicePicker({
  value,
  onChange,
  label = "Voice",
  allowEmpty,
}: {
  value: string;
  onChange: (voiceId: string, voice?: Voice) => void;
  label?: string;
  allowEmpty?: boolean;
}) {
  const { voices, loading, error } = useVoices();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return voices;
    return voices.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.labels && Object.values(v.labels).join(" ").toLowerCase().includes(q)),
    );
  }, [voices, query]);

  const selected = voices.find((v) => v.voice_id === value);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-dim">{label}</span>
        {loading ? <Spinner size={12} /> : null}
      </div>
      <input
        className="nx-input mb-2"
        placeholder="Filter voices…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <select
        className="nx-select"
        value={value}
        onChange={(e) => {
          const v = voices.find((x) => x.voice_id === e.target.value);
          onChange(e.target.value, v);
        }}
      >
        {allowEmpty ? <option value="">No voice</option> : null}
        {value && !selected ? <option value={value}>{value}</option> : null}
        {filtered.map((v) => (
          <option key={v.voice_id} value={v.voice_id}>
            {v.name}
            {v.labels?.accent ? ` · ${v.labels.accent}` : ""}
            {v.category ? ` · ${v.category}` : ""}
          </option>
        ))}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs text-amber-400">Could not load voices: {error}</p>
      ) : selected?.preview_url ? (
        <audio className="mt-2" controls src={selected.preview_url} preload="none" />
      ) : null}
    </div>
  );
}
