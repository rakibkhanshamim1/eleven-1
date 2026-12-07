"use client";

import { useMemo, useRef, useState } from "react";
import { apiDelete, apiForm, apiGet, apiSend, errorMessage } from "@/lib/client";
import {
  Alert, Badge, Card, CopyButton, EmptyState, Field, JsonView, Loading, PageHeader, Slider, Toggle,
} from "@/components/ui";
import { IconMic, IconPlus, IconTrash, IconRefresh, IconUpload } from "@/components/icons";
import { useVoices, type Voice } from "@/components/voice-picker";

export default function VoicesStudio() {
  const { voices, loading, error, reload, invalidate } = useVoices();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Voice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return voices;
    return voices.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.description ?? "").toLowerCase().includes(q) ||
        Object.values(v.labels ?? {}).join(" ").toLowerCase().includes(q),
    );
  }, [voices, query]);

  async function refresh() {
    invalidate();
    await reload();
  }

  async function removeVoice(voice: Voice) {
    if (!confirm(`Delete “${voice.name}”? This cannot be undone.`)) return;
    setProblem(null);
    try {
      await apiDelete(`/voices/${voice.voice_id}`);
      setNotice(`Deleted “${voice.name}”.`);
      if (selected?.voice_id === voice.voice_id) setSelected(null);
      await refresh();
    } catch (err) {
      setProblem(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconMic />}
        title="My Voices"
        subtitle="Clone a voice from samples, tune its defaults, and manage everything in your workspace."
        actions={
          <>
            <button type="button" className="nx-btn-ghost" onClick={() => void refresh()}>
              <IconRefresh width={15} height={15} /> Refresh
            </button>
            <button type="button" className="nx-btn-primary" onClick={() => setCreating((v) => !v)}>
              <IconPlus width={15} height={15} /> Clone a voice
            </button>
          </>
        }
      />

      {notice ? <div className="mb-5"><Alert tone="good">{notice}</Alert></div> : null}
      {problem ? <div className="mb-5"><Alert title="Something went wrong">{problem}</Alert></div> : null}

      {creating ? (
        <div className="mb-6">
          <CloneForm
            onDone={async (message) => {
              setCreating(false);
              setNotice(message);
              await refresh();
            }}
          />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title={`${voices.length} voices`}
          description="Cloned, designed and library voices available to every endpoint."
        >
          <input
            className="nx-input mb-4"
            placeholder="Search by name, description or label…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {loading ? (
            <Loading label="Loading voices…" />
          ) : error ? (
            <Alert title="Could not load voices">{error}</Alert>
          ) : filtered.length === 0 ? (
            <EmptyState title="No voices match">
              Clone one from audio samples, design one from a description, or add one from the Voice Library.
            </EmptyState>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((voice) => (
                <button
                  key={voice.voice_id}
                  type="button"
                  onClick={() => setSelected(voice)}
                  className={`block w-full rounded-[12px] border px-4 py-3 text-left transition ${
                    selected?.voice_id === voice.voice_id
                      ? "border-accent-500/60 bg-accent-500/[0.06]"
                      : "border-line bg-sunken hover:border-line-strong"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-fg">{voice.name}</span>
                    {voice.category ? <Badge>{voice.category}</Badge> : null}
                    {Object.entries(voice.labels ?? {})
                      .slice(0, 3)
                      .map(([k, v]) => (
                        <span key={k} className="nx-chip">{v}</span>
                      ))}
                  </div>
                  {voice.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-fg-dim">{voice.description}</p>
                  ) : null}
                  <p className="mt-1 font-mono text-[10px] text-fg-faint">{voice.voice_id}</p>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-5">
          {selected ? (
            <VoiceDetail
              voice={selected}
              onDelete={() => void removeVoice(selected)}
              onSaved={async (message) => {
                setNotice(message);
                await refresh();
              }}
            />
          ) : (
            <Card title="Voice details">
              <p className="text-sm text-fg-dim">Pick a voice on the left to preview it, edit its metadata and set its default settings.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function CloneForm({ onDone }: { onDone: (message: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [labels, setLabels] = useState("accent: british\nuse case: narration");
  const [files, setFiles] = useState<File[]>([]);
  const [removeNoise, setRemoveNoise] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const totalBytes = files.reduce((n, f) => n + f.size, 0);

  async function submit() {
    if (!name.trim()) return setError("Give the voice a name.");
    if (!files.length) return setError("Add at least one audio sample. One to three minutes of clean speech is ideal.");
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      if (description.trim()) form.append("description", description.trim());
      files.forEach((f) => form.append("files", f));
      form.append("remove_background_noise", String(removeNoise));
      const parsed = parseLabels(labels);
      if (Object.keys(parsed).length) form.append("labels", JSON.stringify(parsed));
      const res = await apiForm<{ voice_id?: string }>("/voices", form);
      await onDone(`Cloned “${name.trim()}”${res.voice_id ? ` (${res.voice_id})` : ""}.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Instant Voice Cloning" description="One to three minutes of clean, single-speaker audio gives the best result.">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Name">
            <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Narrator — Imran" />
          </Field>
          <Field label="Description" hint="Shown in pickers and used by voice search.">
            <textarea
              className="nx-textarea min-h-[80px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Calm, mid-forties, slight Dhaka accent, documentary pacing."
            />
          </Field>
          <Field label="Labels" hint="One per line as `key: value`.">
            <textarea className="nx-textarea min-h-[80px] font-mono text-xs" value={labels} onChange={(e) => setLabels(e.target.value)} />
          </Field>
          <Toggle label="Remove background noise" checked={removeNoise} onChange={setRemoveNoise} hint="Cleans the samples before training." />
        </div>

        <div className="space-y-3">
          <p className="nx-label">Samples</p>
          <input
            ref={inputRef}
            type="file"
            accept="audio/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files ?? [])])}
          />
          <button type="button" className="nx-btn-ghost w-full" onClick={() => inputRef.current?.click()}>
            <IconUpload width={15} height={15} /> Add audio samples
          </button>
          {files.length ? (
            <ul className="space-y-1.5">
              {files.map((f, i) => (
                <li key={i} className="flex items-center justify-between rounded-[9px] border border-line bg-sunken px-3 py-2 text-xs">
                  <span className="truncate text-fg-muted">{f.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-fg-faint">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                    <button
                      type="button"
                      className="text-rose-400"
                      onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                    >
                      <IconTrash width={13} height={13} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-fg-faint">No samples yet.</p>
          )}
          {files.length ? (
            <p className="text-xs text-fg-faint">
              {files.length} files · {(totalBytes / 1024 / 1024).toFixed(2)} MB total
            </p>
          ) : null}
        </div>
      </div>

      {error ? <div className="mt-4"><Alert title="Clone failed">{error}</Alert></div> : null}

      <div className="mt-5 border-t border-line pt-4">
        <button type="button" className="nx-btn-primary" onClick={submit} disabled={busy}>
          {busy ? "Cloning…" : "Create voice"}
        </button>
      </div>
    </Card>
  );
}

function VoiceDetail({
  voice,
  onDelete,
  onSaved,
}: {
  voice: Voice;
  onDelete: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [name, setName] = useState(voice.name);
  const [description, setDescription] = useState(voice.description ?? "");
  const [settings, setSettings] = useState<Record<string, number | boolean> | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [raw, setRaw] = useState<unknown>(null);

  // Reset local edits when a different voice is selected.
  const key = voice.voice_id;
  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    setName(voice.name);
    setDescription(voice.description ?? "");
    setSettings(null);
    setRaw(null);
    setError(null);
  }

  async function loadSettings() {
    setLoadingSettings(true);
    try {
      const data = await apiGet<Record<string, number | boolean>>(`/voices/${voice.voice_id}/settings`);
      setSettings(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingSettings(false);
    }
  }

  async function loadRaw() {
    try {
      setRaw(await apiGet(`/voices/${voice.voice_id}`));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function saveMeta() {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("name", name);
      form.append("description", description);
      await apiForm(`/voices/${voice.voice_id}`, form);
      await onSaved(`Updated “${name}”.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveSettings() {
    if (!settings) return;
    setBusy(true);
    setError(null);
    try {
      await apiSend(`/voices/${voice.voice_id}/settings`, settings);
      await onSaved("Default voice settings saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card
        title={voice.name}
        description={voice.category ? `Category: ${voice.category}` : undefined}
        actions={<CopyButton text={voice.voice_id} label="Copy ID" />}
      >
        {voice.preview_url ? <audio className="mb-4" controls src={voice.preview_url} preload="none" /> : null}
        <div className="space-y-4">
          <Field label="Name">
            <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Description">
            <textarea className="nx-textarea min-h-[80px]" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          {voice.verified_languages?.length ? (
            <div>
              <p className="nx-label">Verified languages</p>
              <div className="flex flex-wrap gap-1.5">
                {voice.verified_languages.slice(0, 12).map((l, i) => (
                  <span key={i} className="nx-chip">
                    {l.language}
                    {l.accent ? ` · ${l.accent}` : ""}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        {error ? <div className="mt-4"><Alert title="Error">{error}</Alert></div> : null}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className="nx-btn-primary" onClick={saveMeta} disabled={busy}>
            Save changes
          </button>
          <button type="button" className="nx-btn-danger" onClick={onDelete}>
            <IconTrash width={14} height={14} /> Delete
          </button>
        </div>
      </Card>

      <Card
        title="Default settings"
        description="Applied whenever a request omits voice_settings."
        actions={
          <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => void loadSettings()}>
            {loadingSettings ? "Loading…" : settings ? "Reload" : "Load"}
          </button>
        }
      >
        {settings ? (
          <div className="space-y-4">
            {(["stability", "similarity_boost", "style", "speed"] as const).map((key) =>
              typeof settings[key] === "number" ? (
                <Slider
                  key={key}
                  label={key.replace(/_/g, " ")}
                  value={settings[key] as number}
                  min={key === "speed" ? 0.7 : 0}
                  max={key === "speed" ? 1.2 : 1}
                  step={0.01}
                  onChange={(v) => setSettings({ ...settings, [key]: v })}
                />
              ) : null,
            )}
            {typeof settings.use_speaker_boost === "boolean" ? (
              <Toggle
                label="Speaker boost"
                checked={settings.use_speaker_boost}
                onChange={(v) => setSettings({ ...settings, use_speaker_boost: v })}
              />
            ) : null}
            <button type="button" className="nx-btn-accent" onClick={saveSettings} disabled={busy}>
              Save defaults
            </button>
          </div>
        ) : (
          <p className="text-xs text-fg-faint">Load the current defaults to edit them.</p>
        )}
      </Card>

      <Card
        title="Raw voice object"
        actions={
          <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => void loadRaw()}>
            Fetch
          </button>
        }
      >
        {raw ? <JsonView data={raw} maxHeight={300} /> : <p className="text-xs text-fg-faint">Includes samples, fine-tuning state and sharing info.</p>}
      </Card>
    </>
  );
}

function parseLabels(input: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of input.split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key && value) out[key] = value;
  }
  return out;
}
