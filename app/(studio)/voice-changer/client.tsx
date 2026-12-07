"use client";

import { useState } from "react";
import { apiBinary, bytes, errorMessage } from "@/lib/client";
import { extensionFor } from "@/lib/catalog";
import { publicConfig } from "@/lib/public-config";
import {
  Alert, AudioResult, Card, FileDrop, Field, GeneratingBars, PageHeader, Toggle, useObjectUrl,
} from "@/components/ui";
import { IconSwap, IconPlay } from "@/components/icons";
import { VoicePicker } from "@/components/voice-picker";
import { ModelPicker, OutputFormatPicker } from "@/components/pickers";
import { MicRecorder } from "@/components/recorder";
import { DEFAULT_VOICE_SETTINGS, VoiceSettingsPanel, type VoiceSettingsValue } from "@/components/voice-settings";

export default function VoiceChangerStudio({
  defaultVoiceId,
  defaultModelId,
  defaultOutputFormat,
}: {
  defaultVoiceId: string;
  defaultModelId: string;
  defaultOutputFormat: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [voiceId, setVoiceId] = useState(defaultVoiceId);
  const [modelId, setModelId] = useState(defaultModelId);
  const [outputFormat, setOutputFormat] = useState(defaultOutputFormat);
  const [removeNoise, setRemoveNoise] = useState(false);
  const [seed, setSeed] = useState("");
  const [settings, setSettings] = useState<VoiceSettingsValue>(DEFAULT_VOICE_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();
  const [sourceUrl, setSourceUrl] = useObjectUrl();

  function pickFile(f: File | null) {
    setFile(f);
    setSourceUrl(f);
  }

  async function convert() {
    if (!file) {
      setError("Upload or record some audio first.");
      return;
    }
    const maxBytes = publicConfig.maxUploadMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(`That file is ${bytes(file.size)}. The configured limit is ${publicConfig.maxUploadMb} MB.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("audio", file);
      form.append("voice_id", voiceId);
      form.append("model_id", modelId);
      form.append("output_format", outputFormat);
      form.append("remove_background_noise", String(removeNoise));
      form.append("voice_settings", JSON.stringify(settings));
      if (seed) form.append("seed", seed);
      const res = await apiBinary("/voice-changer", form);
      setUrl(res.blob);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconSwap />}
        title="Voice Changer"
        subtitle="Speech to speech: your timing, emphasis and emotion, delivered by a different voice."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Source audio" description="Up to 1 hour. Spoken audio works best — clean input, clean output.">
            <FileDrop file={file} onFile={pickFile} hint="MP3, WAV, M4A, OGG, FLAC, WEBM, MP4" />
            <div className="mt-3">
              <MicRecorder onRecorded={pickFile} />
            </div>
            {sourceUrl ? (
              <div className="mt-4">
                <p className="nx-label">Preview source</p>
                <audio controls src={sourceUrl} preload="metadata" />
              </div>
            ) : null}
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={convert} disabled={busy || !file}>
                {busy ? "Converting…" : <><IconPlay width={14} height={14} /> Convert voice</>}
              </button>
            </div>
          </Card>

          {busy ? (
            <Card>
              <GeneratingBars />
            </Card>
          ) : null}
          {error ? <Alert title="Conversion failed">{error}</Alert> : null}
          {url ? (
            <Card title="Result">
              <AudioResult
                url={url}
                filename={`nexplain-voice-changer.${extensionFor(outputFormat)}`}
                meta={file ? `from ${file.name}` : undefined}
                onClear={() => setUrl(null)}
              />
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card>
            <div className="space-y-4">
              <VoicePicker label="Target voice" value={voiceId} onChange={setVoiceId} />
              <ModelPicker family="sts" value={modelId} onChange={setModelId} />
              <OutputFormatPicker value={outputFormat} onChange={setOutputFormat} />
              <Toggle
                label="Remove background noise"
                checked={removeNoise}
                onChange={setRemoveNoise}
                hint="Cleans the input before conversion."
              />
              <Field label="Seed" hint="Optional. Makes the conversion repeatable.">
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
          <Card title="Voice settings">
            <VoiceSettingsPanel value={settings} onChange={setSettings} showSpeed={false} />
          </Card>
        </div>
      </div>
    </>
  );
}
