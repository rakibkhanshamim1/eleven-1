"use client";

import { useMemo, useState } from "react";
import { apiForm, errorMessage } from "@/lib/client";
import { costForSeconds, formatUsd } from "@/lib/pricing";
import {
  Alert, Card, CopyButton, Field, FileDrop, JsonView, Loading, PageHeader, Select, Slider, Tabs, Toggle,
} from "@/components/ui";
import { IconText, IconPlay } from "@/components/icons";
import { ModelPicker, LanguagePicker } from "@/components/pickers";
import { MicRecorder } from "@/components/recorder";

interface Word {
  text: string;
  start?: number;
  end?: number;
  type?: string;
  speaker_id?: string;
}

interface Transcript {
  language_code?: string;
  language_probability?: number;
  text?: string;
  words?: Word[];
  transcription_id?: string;
  additional_formats?: { requested_format: string; file_extension: string; content_type: string; content: string }[];
}

export default function SpeechToTextStudio({ defaultModelId }: { defaultModelId: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [modelId, setModelId] = useState(defaultModelId);
  const [languageCode, setLanguageCode] = useState("");
  const [diarize, setDiarize] = useState(true);
  const [numSpeakers, setNumSpeakers] = useState("");
  const [granularity, setGranularity] = useState("word");
  const [tagAudioEvents, setTagAudioEvents] = useState(true);
  const [keyterms, setKeyterms] = useState("");
  const [numbersFormat, setNumbersFormat] = useState("");
  const [entityDetection, setEntityDetection] = useState(false);
  const [entityRedaction, setEntityRedaction] = useState(false);
  const [multiChannel, setMultiChannel] = useState(false);
  const [noVerbatim, setNoVerbatim] = useState(false);
  const [temperature, setTemperature] = useState(0);
  const [transcriptEdit, setTranscriptEdit] = useState("");
  const [tab, setTab] = useState("text");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Transcript | null>(null);

  const speakers = useMemo(() => {
    if (!result?.words) return [];
    return [...new Set(result.words.map((w) => w.speaker_id).filter(Boolean))] as string[];
  }, [result]);

  const durationSeconds = useMemo(() => {
    const last = result?.words?.filter((w) => typeof w.end === "number").at(-1);
    return last?.end ?? null;
  }, [result]);

  async function transcribe() {
    if (!file && !sourceUrl.trim()) {
      setError("Upload a file, record something, or paste a media URL.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("model_id", modelId);
      if (file) form.append("file", file);
      else form.append("source_url", sourceUrl.trim());
      if (languageCode) form.append("language_code", languageCode);
      form.append("diarize", String(diarize));
      if (diarize && numSpeakers) form.append("num_speakers", numSpeakers);
      form.append("timestamps_granularity", granularity);
      form.append("tag_audio_events", String(tagAudioEvents));
      if (numbersFormat) form.append("numbers_format", numbersFormat);
      if (entityDetection) form.append("entity_detection", "true");
      if (entityRedaction) form.append("entity_redaction", "true");
      if (multiChannel) form.append("use_multi_channel", "true");
      if (noVerbatim) form.append("no_verbatim", "true");
      if (temperature > 0) form.append("temperature", String(temperature));
      if (transcriptEdit.trim()) form.append("transcript_edit", transcriptEdit.trim());
      const terms = keyterms
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean);
      if (terms.length) form.append("keyterms", JSON.stringify(terms));

      const data = await apiForm<Transcript>("/stt", form);
      setResult(data);
      setTab("text");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const estimate = durationSeconds !== null ? costForSeconds(modelId.includes("realtime") || modelId.includes("live") ? "stt-v3-live" : "stt-v3", durationSeconds) : null;

  return (
    <>
      <PageHeader
        icon={<IconText />}
        title="Speech to Text"
        subtitle="Scribe transcription with speaker diarization, word timings, audio events and entity redaction."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Input" description="Upload audio or video, record live, or point at a URL.">
            <FileDrop
              file={file}
              onFile={(f) => {
                setFile(f);
                if (f) setSourceUrl("");
              }}
              hint="Up to 5 GB. MP3, WAV, M4A, MP4, MOV, WEBM…"
            />
            <div className="mt-3">
              <MicRecorder onRecorded={(f) => { setFile(f); setSourceUrl(""); }} />
            </div>
            <div className="mt-4">
              <Field label="…or a media URL" hint="Direct links plus YouTube and TikTok URLs are accepted.">
                <input
                  className="nx-input"
                  value={sourceUrl}
                  placeholder="https://example.com/interview.mp3"
                  onChange={(e) => {
                    setSourceUrl(e.target.value);
                    if (e.target.value) setFile(null);
                  }}
                />
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={transcribe} disabled={busy}>
                {busy ? "Transcribing…" : <><IconPlay width={14} height={14} /> Transcribe</>}
              </button>
              <span className="text-xs text-fg-faint">Billed per second of audio, no minimum.</span>
            </div>
          </Card>

          {busy ? <Card><Loading label="Scribe is listening…" /></Card> : null}
          {error ? <Alert title="Transcription failed">{error}</Alert> : null}

          {result ? (
            <Card
              title="Transcript"
              description={[
                result.language_code ? `Language ${result.language_code}` : null,
                result.language_probability ? `${(result.language_probability * 100).toFixed(1)}% confident` : null,
                durationSeconds !== null ? `${durationSeconds.toFixed(1)}s` : null,
                speakers.length ? `${speakers.length} speakers` : null,
                estimate !== null ? `≈ ${formatUsd(estimate)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              actions={result.text ? <CopyButton text={result.text} label="Copy text" /> : null}
            >
              <Tabs
                tabs={[
                  { id: "text", label: "Text" },
                  { id: "speakers", label: "By speaker" },
                  { id: "words", label: "Word timings" },
                  { id: "formats", label: "Exports" },
                  { id: "raw", label: "Raw JSON" },
                ]}
                active={tab}
                onChange={setTab}
              />
              <div className="pt-4">
                {tab === "text" ? (
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg-soft">
                    {result.text || "No speech detected."}
                  </p>
                ) : null}
                {tab === "speakers" ? <SpeakerView words={result.words ?? []} /> : null}
                {tab === "words" ? <WordTable words={result.words ?? []} /> : null}
                {tab === "formats" ? <Exports formats={result.additional_formats} /> : null}
                {tab === "raw" ? <JsonView data={result} /> : null}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Model">
            <div className="space-y-4">
              <ModelPicker family="stt" value={modelId} onChange={setModelId} />
              <LanguagePicker value={languageCode} onChange={setLanguageCode} autoLabel="Auto-detect" />
            </div>
          </Card>

          <Card title="Speakers">
            <div className="space-y-4">
              <Toggle label="Diarize" checked={diarize} onChange={setDiarize} hint="Split the transcript by speaker." />
              {diarize ? (
                <Field label="Expected speakers" hint="Leave blank to let the model decide. Max 32.">
                  <input
                    className="nx-input"
                    inputMode="numeric"
                    value={numSpeakers}
                    placeholder="auto"
                    onChange={(e) => setNumSpeakers(e.target.value.replace(/\D/g, ""))}
                  />
                </Field>
              ) : null}
              <Toggle
                label="Multi-channel"
                checked={multiChannel}
                onChange={setMultiChannel}
                hint="Treat each channel as its own speaker (up to 5)."
              />
            </div>
          </Card>

          <Card title="Accuracy">
            <div className="space-y-4">
              <Field label="Key terms" hint="One per line. Names, jargon and product names the model should get right.">
                <textarea
                  className="nx-textarea min-h-[80px]"
                  value={keyterms}
                  onChange={(e) => setKeyterms(e.target.value)}
                  placeholder={"NExplain\nElevenLabs\nKubernetes"}
                />
              </Field>
              <Field label="Numbers">
                <Select
                  value={numbersFormat}
                  onChange={setNumbersFormat}
                  placeholder="Model default"
                  options={[
                    { value: "digits", label: "Digits — 42" },
                    { value: "words", label: "Words — forty-two" },
                  ]}
                />
              </Field>
              <Field label="Timestamp granularity">
                <Select
                  value={granularity}
                  onChange={setGranularity}
                  options={[
                    { value: "word", label: "Per word" },
                    { value: "character", label: "Per character" },
                  ]}
                />
              </Field>
              <Slider
                label="Temperature"
                value={temperature}
                min={0}
                max={2}
                step={0.1}
                onChange={setTemperature}
                hint="0 is deterministic. Raise only for very noisy audio."
              />
              <Toggle label="Tag audio events" checked={tagAudioEvents} onChange={setTagAudioEvents} hint="(laughter), (music), (applause)…" />
              <Toggle label="Clean up filler words" checked={noVerbatim} onChange={setNoVerbatim} hint="Drops “um”, “uh” and stutters." />
            </div>
          </Card>

          <Card title="Privacy & post-processing">
            <div className="space-y-4">
              <Toggle label="Detect entities" checked={entityDetection} onChange={setEntityDetection} hint="Names, emails, card numbers…" />
              <Toggle label="Redact entities" checked={entityRedaction} onChange={setEntityRedaction} hint="Replaces detected entities in the output." />
              <Field label="Edit instruction" hint="Natural language post-edit, e.g. “format as meeting minutes”.">
                <textarea
                  className="nx-textarea min-h-[70px]"
                  value={transcriptEdit}
                  onChange={(e) => setTranscriptEdit(e.target.value)}
                />
              </Field>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function SpeakerView({ words }: { words: Word[] }) {
  const blocks: { speaker: string; text: string; start?: number }[] = [];
  for (const w of words) {
    const speaker = w.speaker_id || "speaker_0";
    const last = blocks.at(-1);
    if (last && last.speaker === speaker) last.text += w.text;
    else blocks.push({ speaker, text: w.text, start: w.start });
  }
  if (!blocks.length) return <p className="text-sm text-fg-faint">No word-level data returned.</p>;
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => (
        <div key={i} className="rounded-[10px] border border-line bg-sunken p-3">
          <div className="mb-1 flex items-center gap-2">
            <span className="nx-chip">{b.speaker}</span>
            {b.start !== undefined ? (
              <span className="font-mono text-[11px] text-fg-faint">{b.start.toFixed(2)}s</span>
            ) : null}
          </div>
          <p className="text-sm leading-relaxed text-fg-soft">{b.text.trim()}</p>
        </div>
      ))}
    </div>
  );
}

function WordTable({ words }: { words: Word[] }) {
  if (!words.length) return <p className="text-sm text-fg-faint">No word timings returned.</p>;
  return (
    <div className="max-h-[420px] overflow-auto rounded-[10px] border border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-sunken text-fg-dim">
          <tr>
            <th className="px-3 py-2 font-medium">Text</th>
            <th className="px-3 py-2 font-medium">Start</th>
            <th className="px-3 py-2 font-medium">End</th>
            <th className="px-3 py-2 font-medium">Type</th>
            <th className="px-3 py-2 font-medium">Speaker</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {words.map((w, i) => (
            <tr key={i} className="border-t border-muted text-fg-muted">
              <td className="px-3 py-1.5">{w.text === " " ? "␣" : w.text}</td>
              <td className="px-3 py-1.5">{w.start?.toFixed(3) ?? "—"}</td>
              <td className="px-3 py-1.5">{w.end?.toFixed(3) ?? "—"}</td>
              <td className="px-3 py-1.5">{w.type ?? "—"}</td>
              <td className="px-3 py-1.5">{w.speaker_id ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Exports({ formats }: { formats?: Transcript["additional_formats"] }) {
  if (!formats?.length) {
    return (
      <p className="text-sm text-fg-faint">
        No extra formats were requested. Ask for SRT, WebVTT or plain text via the{" "}
        <code className="rounded bg-muted px-1 font-mono text-xs">additional_formats</code> parameter in the API
        Playground.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {formats.map((f) => (
        <div key={f.requested_format} className="rounded-[10px] border border-line bg-sunken p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="nx-chip">{f.requested_format}</span>
            <div className="flex items-center gap-2">
              <CopyButton text={f.content} />
              <a
                className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
                download={`transcript.${f.file_extension}`}
                href={`data:${f.content_type};charset=utf-8,${encodeURIComponent(f.content)}`}
              >
                Download
              </a>
            </div>
          </div>
          <pre className="max-h-48 overflow-auto font-mono text-[11px] leading-relaxed text-fg-muted">{f.content}</pre>
        </div>
      ))}
    </div>
  );
}
