"use client";

import { useState } from "react";
import { apiSend, errorMessage } from "@/lib/client";
import {
  Alert, Card, Field, GeneratingBars, PageHeader, Slider, Toggle,
} from "@/components/ui";
import { IconSparkle, IconPlay, IconPlus } from "@/components/icons";
import { ModelPicker } from "@/components/pickers";
import { useVoices } from "@/components/voice-picker";

interface Preview {
  audio_base_64?: string;
  audio_base64?: string;
  generated_voice_id: string;
  media_type?: string;
  duration_secs?: number;
  language?: string;
}

const IDEAS = [
  "A warm, unhurried British narrator in his sixties — gravelly, authoritative, like a nature documentary",
  "A bright, fast-talking American woman in her late twenties, podcast host energy, lots of smile in the voice",
  "A calm Indian-accented support agent, measured pace, reassuring and clear on technical detail",
  "A theatrical villain: silky, slow, with a dangerous edge and perfect diction",
];

export default function VoiceDesignStudio({ defaultModelId }: { defaultModelId: string }) {
  const { invalidate } = useVoices();
  const [description, setDescription] = useState(IDEAS[0]);
  const [previewText, setPreviewText] = useState(
    "The storm had been building all afternoon, and by six o'clock the whole valley had gone the colour of slate.",
  );
  const [autoText, setAutoText] = useState(false);
  const [modelId, setModelId] = useState(defaultModelId);
  const [guidance, setGuidance] = useState(5);
  const [loudness, setLoudness] = useState(0.5);
  const [quality, setQuality] = useState(0.9);
  const [seed, setSeed] = useState("");

  const [previews, setPreviews] = useState<Preview[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState("");

  async function design() {
    if (description.trim().length < 20) {
      setError("Describe the voice in at least 20 characters — the more detail, the better the match.");
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const res = await apiSend<{ previews?: Preview[] }>("/voice-design/preview", {
        voice_description: description,
        text: autoText ? undefined : previewText,
        auto_generate_text: autoText,
        model_id: modelId,
        guidance_scale: guidance,
        loudness,
        quality,
        seed: seed ? Number(seed) : undefined,
      });
      setPreviews(res.previews ?? []);
      if (!res.previews?.length) setError("The API returned no previews. Try a longer description.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function save(preview: Preview) {
    const name = voiceName.trim() || description.split(/[,.]/)[0].slice(0, 40);
    setSavingId(preview.generated_voice_id);
    setError(null);
    try {
      const res = await apiSend<{ voice_id?: string }>("/voice-design/create", {
        voice_name: name,
        voice_description: description,
        generated_voice_id: preview.generated_voice_id,
        played_not_selected_voice_ids: previews
          .filter((p) => p.generated_voice_id !== preview.generated_voice_id)
          .map((p) => p.generated_voice_id),
      });
      invalidate();
      setSaved(`Saved “${name}”${res.voice_id ? ` as ${res.voice_id}` : ""}. It is now in My Voices.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconSparkle />}
        title="Voice Design"
        subtitle="Describe a voice that does not exist yet. Generate candidates, audition them, keep the one you want."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Voice description" description="Age, accent, texture, pace, attitude, recording style.">
            <textarea
              className="nx-textarea min-h-[120px] text-[15px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {IDEAS.map((idea, i) => (
                <button key={i} type="button" className="nx-chip hover:border-accent-500/50" onClick={() => setDescription(idea)}>
                  {idea.split(" ").slice(0, 4).join(" ")}…
                </button>
              ))}
            </div>
          </Card>

          <Card title="Audition script">
            <Toggle
              label="Let the model write the audition line"
              checked={autoText}
              onChange={setAutoText}
              hint="Otherwise your text is used for every candidate."
            />
            {!autoText ? (
              <textarea
                className="nx-textarea mt-3 min-h-[90px]"
                value={previewText}
                onChange={(e) => setPreviewText(e.target.value)}
              />
            ) : null}
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={design} disabled={busy}>
                {busy ? "Designing…" : <><IconPlay width={14} height={14} /> Generate candidates</>}
              </button>
            </div>
          </Card>

          {busy ? (
            <Card>
              <GeneratingBars />
            </Card>
          ) : null}
          {error ? <Alert title="Voice design failed">{error}</Alert> : null}
          {saved ? <Alert tone="good" title="Voice saved">{saved}</Alert> : null}

          {previews.length ? (
            <Card title={`${previews.length} candidates`} description="Audition each one, then save your favourite.">
              <Field label="Name for the saved voice">
                <input
                  className="nx-input"
                  value={voiceName}
                  placeholder={description.split(/[,.]/)[0].slice(0, 40)}
                  onChange={(e) => setVoiceName(e.target.value)}
                />
              </Field>
              <div className="mt-4 space-y-3">
                {previews.map((p, i) => {
                  const b64 = p.audio_base_64 ?? p.audio_base64 ?? "";
                  const src = b64 ? `data:${p.media_type || "audio/mpeg"};base64,${b64}` : "";
                  return (
                    <div key={p.generated_voice_id} className="rounded-[12px] border border-line bg-sunken p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="nx-chip">Candidate {i + 1}</span>
                        <span className="font-mono text-[10px] text-fg-faint">{p.generated_voice_id.slice(0, 18)}…</span>
                      </div>
                      {src ? <audio controls src={src} preload="metadata" /> : <p className="text-xs text-fg-faint">No audio in response</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-fg-faint">
                          {p.duration_secs ? `${p.duration_secs.toFixed(1)}s` : ""}
                          {p.language ? ` · ${p.language}` : ""}
                        </span>
                        <button
                          type="button"
                          className="nx-btn-accent !px-3 !py-1.5 !text-xs"
                          onClick={() => save(p)}
                          disabled={savingId !== null}
                        >
                          <IconPlus width={13} height={13} />
                          {savingId === p.generated_voice_id ? "Saving…" : "Keep this voice"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Settings">
            <div className="space-y-4">
              <ModelPicker family="ttv" value={modelId} onChange={setModelId} />
              <Slider
                label="Guidance scale"
                value={guidance}
                min={0}
                max={100}
                step={1}
                onChange={setGuidance}
                format={(v) => v.toFixed(0)}
                hint="Higher sticks to the description; lower explores more."
              />
              <Slider label="Loudness" value={loudness} min={-1} max={1} step={0.05} onChange={setLoudness} />
              <Slider label="Quality" value={quality} min={-1} max={1} step={0.05} onChange={setQuality} />
              <Field label="Seed" hint="Reuse a seed to regenerate the same candidates.">
                <input
                  className="nx-input"
                  inputMode="numeric"
                  value={seed}
                  placeholder="random"
                  onChange={(e) => setSeed(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
