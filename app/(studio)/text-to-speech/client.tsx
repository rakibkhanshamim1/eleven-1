"use client";

import { useMemo, useState } from "react";
import { apiBinary, apiSend, errorMessage } from "@/lib/client";
import { AUDIO_TAGS, LANGUAGES, MODELS, extensionFor, modelById } from "@/lib/catalog";
import { costForCharacters, formatUsd } from "@/lib/pricing";
import { publicConfig } from "@/lib/public-config";
import {
  Alert, Dropdown, Field, JsonView, Select, Slider, Toggle, useObjectUrl, voiceGradient,
} from "@/components/ui";
import { IconChevron, IconDownload, IconPlay, IconSearch, IconSliders } from "@/components/icons";
import { useVoices, type Voice } from "@/components/voice-picker";
import { OutputFormatPicker } from "@/components/pickers";

interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

interface TimestampResponse {
  audio_base64?: string;
  alignment?: Alignment;
  normalized_alignment?: Alignment;
}

const PLACEHOLDER =
  "Start typing here or paste any text you want to turn into lifelike speech…";

const DEFAULT_SETTINGS = {
  speed: 1,
  stability: 0.5,
  similarity_boost: 0.75,
  style: 0,
  use_speaker_boost: true,
};

export default function TextToSpeechStudio({
  defaultVoiceId,
  defaultModelId,
  defaultOutputFormat,
}: {
  defaultVoiceId: string;
  defaultModelId: string;
  defaultOutputFormat: string;
}) {
  const { voices } = useVoices();

  const [text, setText] = useState("");
  const [voiceId, setVoiceId] = useState(defaultVoiceId);
  const [autoPicked, setAutoPicked] = useState(false);

  // ELEVENLABS_DEFAULT_VOICE_ID may name a voice this workspace does not have.
  // Once the real list arrives, fall back to the first voice rather than
  // leaving the picker reading "Select a voice" with an unusable id behind it.
  if (!autoPicked && voices.length > 0 && !voices.some((v) => v.voice_id === voiceId)) {
    setAutoPicked(true);
    setVoiceId(voices[0].voice_id);
  }
  const [modelId, setModelId] = useState(defaultModelId);
  const [languageCode, setLanguageCode] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [outputFormat, setOutputFormat] = useState(defaultOutputFormat);

  const [seed, setSeed] = useState("");
  const [previousText, setPreviousText] = useState("");
  const [nextText, setNextText] = useState("");
  const [normalization, setNormalization] = useState<"auto" | "on" | "off">("auto");
  const [usePvcAsIvc, setUsePvcAsIvc] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [wantTimestamps, setWantTimestamps] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();
  const [meta, setMeta] = useState("");
  const [alignment, setAlignment] = useState<Alignment | null>(null);

  const model = modelById(modelId);
  const charLimit = model?.charLimit ?? 10000;
  const overLimit = text.length > charLimit;
  const supportsTags = modelId.startsWith("eleven_v3") || modelId.startsWith("eleven_v4");
  const selectedVoice = voices.find((v) => v.voice_id === voiceId);

  const estimate = useMemo(() => {
    const flash = modelId.includes("flash") || modelId.includes("turbo") || modelId.includes("conversational");
    return costForCharacters(flash ? "tts-flash" : "tts-v2-multi", text.length);
  }, [modelId, text.length]);

  const body = {
    text,
    voice_id: voiceId,
    model_id: modelId,
    output_format: outputFormat,
    language_code: languageCode || undefined,
    seed: seed ? Number(seed) : undefined,
    previous_text: previousText || undefined,
    next_text: nextText || undefined,
    apply_text_normalization: normalization,
    use_pvc_as_ivc: usePvcAsIvc || undefined,
    voice_settings: settings,
  };

  async function generate() {
    if (!text.trim()) {
      setError("Enter some text first.");
      return;
    }
    setBusy(true);
    setError(null);
    setAlignment(null);
    try {
      if (wantTimestamps) {
        const res = await apiSend<TimestampResponse>("/tts/timestamps", body);
        if (!res.audio_base64) throw new Error("No audio returned");
        const bin = Uint8Array.from(atob(res.audio_base64), (c) => c.charCodeAt(0));
        setUrl(new Blob([bin], { type: "audio/mpeg" }));
        setAlignment(res.normalized_alignment ?? res.alignment ?? null);
        setMeta(`${text.length.toLocaleString()} characters · with timestamps`);
      } else {
        const res = await apiBinary(streaming ? "/tts/stream" : "/tts", body);
        setUrl(res.blob);
        setMeta(
          [
            `${text.length.toLocaleString()} characters`,
            res.characterCost ? `${res.characterCost} credits` : null,
            streaming ? "streamed" : null,
          ]
            .filter(Boolean)
            .join(" · "),
        );
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[880px]">
      <h1 className="mb-5 text-[22px] font-semibold tracking-tight text-fg">Text to Speech</h1>

      {/* ------------------------------------------------------- composer */}
      <div className="nx-elevate overflow-visible rounded-[18px] border border-line bg-card">
        <textarea
          className="min-h-[300px] w-full resize-none rounded-t-[18px] border-0 bg-transparent px-6 py-6 text-[16px] leading-[1.75] text-fg outline-none placeholder:text-fg-faint"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={PLACEHOLDER}
          spellCheck={false}
        />

        {supportsTags ? (
          <div className="flex flex-wrap gap-1.5 px-6 pb-4">
            {AUDIO_TAGS.slice(0, 10).map((tag) => (
              <button
                key={tag}
                type="button"
                className="rounded-full border border-line bg-sunken px-2.5 py-1 text-[11px] text-fg-muted transition hover:border-line-strong hover:text-fg"
                onClick={() => setText((t) => (t && !t.endsWith(" ") ? `${t} ${tag} ` : `${t}${tag} `))}
              >
                {tag}
              </button>
            ))}
          </div>
        ) : null}

        {/* toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-3 sm:px-4">
          <VoiceMenu voices={voices} value={voiceId} selected={selectedVoice} onChange={setVoiceId} />
          <ModelMenu value={modelId} onChange={setModelId} />
          <LanguageMenu value={languageCode} onChange={setLanguageCode} />

          <div className="ml-auto flex items-center gap-2">
            <span
              className={`hidden tabular-nums text-xs sm:inline ${overLimit ? "text-rose-400" : "text-fg-faint"}`}
            >
              {text.length.toLocaleString()} / {charLimit.toLocaleString()}
            </span>
            <button
              type="button"
              aria-label="Voice settings"
              onClick={() => setShowSettings((v) => !v)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                showSettings
                  ? "border-fg bg-fg text-white"
                  : "border-line bg-card text-fg-muted hover:border-line-strong hover:text-fg"
              }`}
            >
              <IconSliders width={16} height={16} />
            </button>
            <button
              type="button"
              onClick={generate}
              disabled={busy || overLimit || !text.trim()}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-fg px-4 text-[13px] font-medium text-white transition hover:bg-fg-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? (
                <>
                  <svg className="nx-spin" width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Generating
                </>
              ) : (
                <>
                  <IconPlay width={13} height={13} /> Generate speech
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {overLimit ? (
        <p className="mt-2 text-xs text-rose-400">
          {model?.name} accepts {charLimit.toLocaleString()} characters per request. Shorten the script or pick a model
          with a larger limit.
        </p>
      ) : publicConfig.showCostEstimates && estimate !== null && text.length > 0 ? (
        <p className="mt-2 text-xs text-fg-faint">≈ {formatUsd(estimate)} at list price</p>
      ) : null}

      {/* -------------------------------------------------- voice settings */}
      {showSettings ? (
        <div className="nx-fade-up mt-4 rounded-[16px] border border-line bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Voice settings</h2>
            <button
              type="button"
              className="text-xs text-fg-dim underline underline-offset-4 hover:text-fg"
              onClick={() => setSettings(DEFAULT_SETTINGS)}
            >
              Reset values
            </button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Slider
              label="Speed"
              value={settings.speed}
              min={0.7}
              max={1.2}
              step={0.01}
              onChange={(v) => setSettings({ ...settings, speed: v })}
              format={(v) => `${v.toFixed(2)}×`}
              hint="Slower is clearer; faster can clip consonants."
            />
            <Slider
              label="Stability"
              value={settings.stability}
              onChange={(v) => setSettings({ ...settings, stability: v })}
              hint="Lower is more expressive, higher is more consistent."
            />
            <Slider
              label="Similarity"
              value={settings.similarity_boost}
              onChange={(v) => setSettings({ ...settings, similarity_boost: v })}
              hint="How closely the output tracks the original voice."
            />
            <Slider
              label="Style exaggeration"
              value={settings.style}
              onChange={(v) => setSettings({ ...settings, style: v })}
              hint="Amplifies the speaker's style. Costs latency above 0."
            />
          </div>
          <div className="mt-5 border-t border-line pt-4">
            <Toggle
              label="Speaker boost"
              checked={settings.use_speaker_boost}
              onChange={(v) => setSettings({ ...settings, use_speaker_boost: v })}
              hint="Improves similarity at a small latency cost."
            />
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert title="Generation failed">{error}</Alert>
        </div>
      ) : null}

      {/* -------------------------------------------------------- result */}
      {url ? (
        <div className="nx-fade-up mt-4 rounded-[16px] border border-line bg-card p-5">
          <div className="mb-3 flex items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
              style={{ background: voiceGradient(voiceId) }}
            >
              <IconPlay width={14} height={14} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-fg">{selectedVoice?.name ?? "Generated speech"}</p>
              <p className="truncate text-xs text-fg-faint">{meta}</p>
            </div>
            <a
              className="nx-btn-ghost ml-auto !px-3 !py-1.5 !text-xs"
              href={url}
              download={`nexplain-speech.${extensionFor(outputFormat)}`}
            >
              <IconDownload width={14} height={14} /> Download
            </a>
          </div>
          <audio controls src={url} preload="metadata" />
          {alignment ? (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs text-fg-dim hover:text-fg">
                Character timings ({alignment.characters.length.toLocaleString()} characters)
              </summary>
              <div className="mt-3 flex flex-wrap gap-px font-mono text-[11px] leading-5">
                {alignment.characters.map((ch, i) => (
                  <span
                    key={i}
                    title={`${alignment.character_start_times_seconds[i]?.toFixed(3)}s → ${alignment.character_end_times_seconds[i]?.toFixed(3)}s`}
                    className="rounded bg-sunken px-1 text-fg-muted hover:bg-muted"
                  >
                    {ch === " " ? "␣" : ch}
                  </span>
                ))}
              </div>
            </details>
          ) : null}
        </div>
      ) : null}

      {/* ------------------------------------------------------ advanced */}
      <details className="mt-4 rounded-[16px] border border-line bg-card">
        <summary className="cursor-pointer px-5 py-4 text-sm font-medium text-fg-soft hover:text-fg">
          Advanced options
        </summary>
        <div className="grid gap-5 border-t border-line p-5 sm:grid-cols-2">
          <OutputFormatPicker value={outputFormat} onChange={setOutputFormat} />
          <Field label="Seed" hint="0 – 4294967295. Same seed plus same input gives a repeatable result.">
            <input
              className="nx-input"
              inputMode="numeric"
              value={seed}
              placeholder="random"
              onChange={(e) => setSeed(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Field label="Text normalization">
            <Select
              value={normalization}
              onChange={(v) => setNormalization(v as "auto" | "on" | "off")}
              options={[
                { value: "auto", label: "Auto" },
                { value: "on", label: "On — spell out numbers, dates, currency" },
                { value: "off", label: "Off — read the text verbatim" },
              ]}
            />
          </Field>
          <div className="space-y-3 self-end">
            <Toggle
              label="Stream the response"
              checked={streaming}
              onChange={setStreaming}
              hint="Starts playing before the whole file is rendered."
            />
            <Toggle
              label="Return character timestamps"
              checked={wantTimestamps}
              onChange={setWantTimestamps}
              hint="For captions and lip sync. Takes priority over streaming."
            />
            <Toggle
              label="Use PVC as IVC"
              checked={usePvcAsIvc}
              onChange={setUsePvcAsIvc}
              hint="Renders a professional clone with the faster instant-clone pipeline."
            />
          </div>
          <Field label="Previous text" hint="Context so prosody flows across chunks.">
            <textarea
              className="nx-textarea min-h-[70px]"
              value={previousText}
              onChange={(e) => setPreviousText(e.target.value)}
            />
          </Field>
          <Field label="Next text">
            <textarea
              className="nx-textarea min-h-[70px]"
              value={nextText}
              onChange={(e) => setNextText(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <p className="nx-label">Request body</p>
            <JsonView data={body} maxHeight={240} />
          </div>
        </div>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------ toolbar menus */

function PillShell({ children, open }: { children: React.ReactNode; open: boolean }) {
  return (
    <span
      className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] transition ${
        open ? "border-fg-dim bg-sunken text-fg" : "border-line bg-card text-fg-soft hover:border-line-strong hover:bg-sunken"
      }`}
    >
      {children}
    </span>
  );
}

function VoiceMenu({
  voices,
  value,
  selected,
  onChange,
}: {
  voices: Voice[];
  value: string;
  selected?: Voice;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return voices;
    return voices.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        Object.values(v.labels ?? {}).join(" ").toLowerCase().includes(q),
    );
  }, [voices, query]);

  return (
    <Dropdown
      width={320}
      trigger={(open) => (
        <PillShell open={open}>
          <span
            className="h-5 w-5 shrink-0 rounded-full"
            style={{ background: voiceGradient(value || "default") }}
          />
          <span className="max-w-[140px] truncate font-medium">{selected?.name ?? "Select a voice"}</span>
          <IconChevron width={14} height={14} className="text-fg-faint" />
        </PillShell>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
            <IconSearch width={15} height={15} className="text-fg-faint" />
            <input
              autoFocus
              className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-faint"
              placeholder="Search voices…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="max-h-[300px] overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-fg-faint">
                {voices.length === 0 ? "Add your API key to load voices." : "No voice matches that search."}
              </p>
            ) : (
              filtered.map((v) => (
                <button
                  key={v.voice_id}
                  type="button"
                  onClick={() => {
                    onChange(v.voice_id);
                    close();
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-sunken ${
                    v.voice_id === value ? "bg-sunken" : ""
                  }`}
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-full"
                    style={{ background: voiceGradient(v.voice_id) }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-fg">{v.name}</span>
                    <span className="block truncate text-[11px] text-fg-faint">
                      {[v.labels?.accent, v.labels?.gender, v.category].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                  {v.voice_id === value ? <span className="text-[11px] text-fg-dim">Selected</span> : null}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </Dropdown>
  );
}

function ModelMenu({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const options = MODELS.filter((m) => m.family === "tts" && m.badge !== "deprecated");
  const current = options.find((m) => m.id === value);
  return (
    <Dropdown
      width={320}
      trigger={(open) => (
        <PillShell open={open}>
          <span className="max-w-[170px] truncate">{current?.name ?? value}</span>
          <IconChevron width={14} height={14} className="text-fg-faint" />
        </PillShell>
      )}
    >
      {(close) => (
        <div className="max-h-[320px] overflow-y-auto py-1">
          {options.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onChange(m.id);
                close();
              }}
              className={`block w-full px-3 py-2.5 text-left transition hover:bg-sunken ${
                m.id === value ? "bg-sunken" : ""
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-fg">{m.name}</span>
                {m.badge === "new" ? (
                  <span className="rounded-full border border-fg/15 bg-fg/[0.06] px-1.5 text-[9px] font-semibold uppercase text-fg">
                    new
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-fg-faint">{m.blurb}</span>
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  );
}

function LanguageMenu({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const current = LANGUAGES.find((l) => l.code === value);
  return (
    <Dropdown
      width={260}
      trigger={(open) => (
        <PillShell open={open}>
          <span className="truncate">{current ? current.name : "Auto"}</span>
          <IconChevron width={14} height={14} className="text-fg-faint" />
        </PillShell>
      )}
    >
      {(close) => (
        <div className="max-h-[300px] overflow-y-auto py-1">
          <button
            type="button"
            onClick={() => {
              onChange("");
              close();
            }}
            className={`block w-full px-3 py-2 text-left text-[13px] transition hover:bg-sunken ${
              value === "" ? "bg-sunken font-medium text-fg" : "text-fg-soft"
            }`}
          >
            Auto — let the model decide
          </button>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => {
                onChange(l.code);
                close();
              }}
              className={`block w-full px-3 py-2 text-left text-[13px] transition hover:bg-sunken ${
                value === l.code ? "bg-sunken font-medium text-fg" : "text-fg-soft"
              }`}
            >
              {l.name} <span className="text-fg-faint">({l.code})</span>
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  );
}
