"use client";

import { useState } from "react";
import { apiForm, errorMessage } from "@/lib/client";
import { Alert, Card, CopyButton, Field, FileDrop, JsonView, PageHeader, Toggle } from "@/components/ui";
import { IconMegaphone, IconPlay } from "@/components/icons";
import { VoicePicker } from "@/components/voice-picker";
import { ModelPicker } from "@/components/pickers";

interface AudioNativeResult {
  project_id?: string;
  converting?: boolean;
  html_snippet?: string;
}

export default function AudioNativeStudio({
  defaultVoiceId,
  defaultModelId,
}: {
  defaultVoiceId: string;
  defaultModelId: string;
}) {
  const [name, setName] = useState("Blog player");
  const [author, setAuthor] = useState("");
  const [title, setTitle] = useState("");
  const [voiceId, setVoiceId] = useState(defaultVoiceId);
  const [modelId, setModelId] = useState(defaultModelId);
  const [textColor, setTextColor] = useState("#f1f1f6");
  const [backgroundColor, setBackgroundColor] = useState("#15151d");
  const [small, setSmall] = useState(false);
  const [autoConvert, setAutoConvert] = useState(true);
  const [sessionization, setSessionization] = useState("1");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AudioNativeResult | null>(null);

  async function create() {
    if (!name.trim()) return setError("Give the player a name.");
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      if (author.trim()) form.append("author", author.trim());
      if (title.trim()) form.append("title", title.trim());
      form.append("voice_id", voiceId);
      form.append("model_id", modelId);
      form.append("text_color", textColor);
      form.append("background_color", backgroundColor);
      form.append("small", String(small));
      form.append("auto_convert", String(autoConvert));
      form.append("sessionization", sessionization);
      if (file) form.append("file", file);
      setResult(await apiForm<AudioNativeResult>("/audio-native", form));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const snippet =
    result?.html_snippet ??
    (result?.project_id
      ? `<div id="elevenlabs-audionative-widget" data-height="90" data-width="100%" data-frameborder="no" data-scrolling="no" data-publicuserid="" data-playerurl="https://elevenlabs.io/player/index.html" data-projectid="${result.project_id}">Loading audio…</div><script src="https://elevenlabs.io/player/audioNativeHelper.js"></script>`
      : "");

  return (
    <>
      <PageHeader
        icon={<IconMegaphone />}
        title="Audio Native"
        subtitle="A narrated player you embed in an article. Readers press play; the audio is generated and cached for you."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Player" description="Upload the article HTML or text, or leave it empty and let the embed scrape the page.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Title (shown in the player)">
                <input className="nx-input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="Author">
                <input className="nx-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
              </Field>
              <Field label="Sessionization" hint="Minutes before a replay counts as a new listen.">
                <input
                  className="nx-input"
                  inputMode="numeric"
                  value={sessionization}
                  onChange={(e) => setSessionization(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
            </div>
            <div className="mt-4">
              <FileDrop file={file} onFile={setFile} accept=".html,.txt,.md" hint="HTML, TXT or Markdown — optional" />
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={create} disabled={busy}>
                {busy ? "Creating…" : <><IconPlay width={14} height={14} /> Create player</>}
              </button>
            </div>
          </Card>

          {error ? <Alert title="Could not create the player">{error}</Alert> : null}

          {result ? (
            <>
              <Card title="Embed code" actions={snippet ? <CopyButton text={snippet} label="Copy" /> : null}>
                {snippet ? (
                  <pre className="overflow-auto rounded-[10px] border border-line bg-sunken p-4 font-mono text-[11px] leading-relaxed text-fg-muted">
                    {snippet}
                  </pre>
                ) : (
                  <p className="text-sm text-fg-dim">The API did not return a snippet. The raw response is below.</p>
                )}
                {result.converting ? (
                  <p className="mt-3 text-xs text-amber-400">Still converting — the player will be silent until it finishes.</p>
                ) : null}
              </Card>
              <Card title="Raw response">
                <JsonView data={result} maxHeight={240} />
              </Card>
            </>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Voice">
            <div className="space-y-4">
              <VoicePicker value={voiceId} onChange={setVoiceId} />
              <ModelPicker family="tts" value={modelId} onChange={setModelId} />
            </div>
          </Card>
          <Card title="Appearance">
            <div className="space-y-4">
              <Field label="Text colour">
                <div className="flex items-center gap-2">
                  <input type="color" className="h-9 w-12 rounded border border-line bg-sunken" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                  <input className="nx-input font-mono" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                </div>
              </Field>
              <Field label="Background colour">
                <div className="flex items-center gap-2">
                  <input type="color" className="h-9 w-12 rounded border border-line bg-sunken" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} />
                  <input className="nx-input font-mono" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} />
                </div>
              </Field>
              <Toggle label="Compact player" checked={small} onChange={setSmall} />
              <Toggle label="Convert immediately" checked={autoConvert} onChange={setAutoConvert} />
            </div>
            <div
              className="mt-4 rounded-[10px] border border-line p-3"
              style={{ background: backgroundColor, color: textColor }}
            >
              <p className="text-xs opacity-70">Preview</p>
              <p className="mt-1 text-sm font-medium">{title || name}</p>
              <p className="text-xs opacity-70">{author || "Author"} · 4 min listen</p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
