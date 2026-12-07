"use client";

import { useState } from "react";
import { apiBinary, errorMessage } from "@/lib/client";
import { extensionFor } from "@/lib/catalog";
import { costForSeconds, formatUsd } from "@/lib/pricing";
import {
  Alert, AudioResult, Card, GeneratingBars, PageHeader, Slider, Toggle, useObjectUrl,
} from "@/components/ui";
import { IconBolt, IconPlay } from "@/components/icons";
import { ModelPicker, OutputFormatPicker } from "@/components/pickers";

const IDEAS = [
  "Heavy wooden door creaking open in a stone cathedral",
  "Retro arcade coin insert followed by a power-up chime",
  "Distant thunder rolling over a wheat field, light rain",
  "Cyberpunk hover car passing at speed, doppler whoosh",
  "Glass bottle shattering on tile, long reverb tail",
  "Cosy fireplace crackle with occasional pops",
];

export default function SoundEffectsStudio({
  defaultModelId,
  defaultOutputFormat,
}: {
  defaultModelId: string;
  defaultOutputFormat: string;
}) {
  const [text, setText] = useState(IDEAS[0]);
  const [modelId, setModelId] = useState(defaultModelId);
  const [outputFormat, setOutputFormat] = useState(defaultOutputFormat);
  const [autoDuration, setAutoDuration] = useState(true);
  const [durationSeconds, setDurationSeconds] = useState(4);
  const [promptInfluence, setPromptInfluence] = useState(0.3);
  const [loop, setLoop] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();

  const estimate = costForSeconds("sfx", autoDuration ? 4 : durationSeconds);

  async function generate() {
    if (!text.trim()) {
      setError("Describe the sound you want.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiBinary("/sound-effects", {
        text,
        model_id: modelId,
        output_format: outputFormat,
        duration_seconds: autoDuration ? null : durationSeconds,
        prompt_influence: promptInfluence,
        loop,
      });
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
        icon={<IconBolt />}
        title="Sound Effects"
        subtitle="Describe a sound and get a royalty-free, production-ready effect. Loops included."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Prompt" description="Be specific about material, space and movement.">
            <textarea
              className="nx-textarea min-h-[120px] text-[15px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Footsteps on wet gravel, slow, with distant traffic"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" className="nx-chip hover:border-accent-500/50" onClick={() => setText(idea)}>
                  {idea.slice(0, 34)}…
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={generate} disabled={busy}>
                {busy ? "Designing…" : <><IconPlay width={14} height={14} /> Generate effect</>}
              </button>
              {estimate !== null ? <span className="text-xs text-fg-faint">≈ {formatUsd(estimate)}</span> : null}
            </div>
          </Card>

          {busy ? (
            <Card>
              <GeneratingBars />
            </Card>
          ) : null}
          {error ? <Alert title="Generation failed">{error}</Alert> : null}
          {url ? (
            <Card title="Result">
              <AudioResult
                url={url}
                filename={`nexplain-sfx.${extensionFor(outputFormat)}`}
                meta={autoDuration ? "auto duration" : `${durationSeconds}s`}
                onClear={() => setUrl(null)}
              />
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Settings">
            <div className="space-y-4">
              <ModelPicker family="sfx" value={modelId} onChange={setModelId} />
              <Toggle
                label="Let the model choose the length"
                checked={autoDuration}
                onChange={setAutoDuration}
                hint="Turn off to pin an exact duration."
              />
              {!autoDuration ? (
                <Slider
                  label="Duration"
                  value={durationSeconds}
                  min={0.5}
                  max={30}
                  step={0.5}
                  onChange={setDurationSeconds}
                  format={(v) => `${v.toFixed(1)}s`}
                />
              ) : null}
              <Slider
                label="Prompt influence"
                value={promptInfluence}
                onChange={setPromptInfluence}
                hint="Higher follows your words closely; lower is more creative."
              />
              <Toggle label="Seamless loop" checked={loop} onChange={setLoop} hint="Good for ambiences and beds." />
              <OutputFormatPicker value={outputFormat} onChange={setOutputFormat} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
