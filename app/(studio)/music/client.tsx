"use client";

import { useState } from "react";
import { apiBinary, apiSend, errorMessage } from "@/lib/client";
import { costForSeconds, formatUsd } from "@/lib/pricing";
import {
  Alert, AudioResult, Card, GeneratingBars, JsonView, PageHeader, Slider, Toggle, useObjectUrl,
} from "@/components/ui";
import { IconMusic, IconPlay, IconSparkle } from "@/components/icons";
import { ModelPicker } from "@/components/pickers";

const IDEAS = [
  "Warm lo-fi hip hop with dusty vinyl crackle, mellow Rhodes chords and a lazy boom-bap drum loop",
  "Euphoric trance build with supersaw stabs, rolling bassline and a huge filtered breakdown at 138 BPM",
  "Cinematic orchestral trailer: low brass pulses, staccato strings, taiko hits, big final swell",
  "Indie folk with fingerpicked acoustic guitar, close-mic'd female vocal and brushed drums",
  "Dark synthwave with analog arpeggios, gated reverb snare and neon-soaked lead",
];

export default function MusicStudio({ defaultModelId }: { defaultModelId: string }) {
  const [prompt, setPrompt] = useState(IDEAS[0]);
  const [lengthSeconds, setLengthSeconds] = useState(30);
  const [modelId, setModelId] = useState(defaultModelId);
  const [instrumental, setInstrumental] = useState(false);
  const [planText, setPlanText] = useState("");
  const [usePlan, setUsePlan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [planBusy, setPlanBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();

  const estimate = costForSeconds("music", lengthSeconds);

  async function buildPlan() {
    setPlanBusy(true);
    setError(null);
    try {
      const plan = await apiSend<unknown>("/music/plan", {
        prompt,
        music_length_ms: lengthSeconds * 1000,
        model_id: modelId,
      });
      setPlanText(JSON.stringify(plan, null, 2));
      setUsePlan(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPlanBusy(false);
    }
  }

  async function compose() {
    setBusy(true);
    setError(null);
    try {
      let compositionPlan: unknown;
      if (usePlan && planText.trim()) {
        try {
          compositionPlan = JSON.parse(planText);
        } catch {
          throw new Error("The composition plan is not valid JSON.");
        }
      }
      const res = await apiBinary("/music", {
        prompt: compositionPlan ? undefined : prompt,
        composition_plan: compositionPlan,
        music_length_ms: compositionPlan ? undefined : lengthSeconds * 1000,
        model_id: modelId,
        force_instrumental: instrumental,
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
        icon={<IconMusic />}
        title="Music"
        subtitle="Describe a track and get studio-quality music with vocals, up to five minutes long."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Prompt" description="Genre, instrumentation, tempo, mood and arrangement all help.">
            <textarea
              className="nx-textarea min-h-[140px] text-[15px]"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Upbeat afrobeat with log drums, bright marimba hook and layered male vocals"
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {IDEAS.map((idea, i) => (
                <button key={i} type="button" className="nx-chip hover:border-accent-500/50" onClick={() => setPrompt(idea)}>
                  {idea.split(" ").slice(0, 4).join(" ")}…
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={compose} disabled={busy}>
                {busy ? "Composing…" : <><IconPlay width={14} height={14} /> Compose track</>}
              </button>
              <button type="button" className="nx-btn-ghost" onClick={buildPlan} disabled={planBusy}>
                <IconSparkle width={14} height={14} /> {planBusy ? "Planning…" : "Draft composition plan"}
              </button>
              {estimate !== null ? <span className="text-xs text-fg-faint">≈ {formatUsd(estimate)}</span> : null}
            </div>
          </Card>

          {busy ? (
            <Card>
              <GeneratingBars />
              <p className="mt-2 text-xs text-fg-faint">
                Music takes longer than speech — a 30 second track usually lands in under a minute.
              </p>
            </Card>
          ) : null}
          {error ? <Alert title="Composition failed">{error}</Alert> : null}
          {url ? (
            <Card title="Result">
              <AudioResult url={url} filename="nexplain-music.mp3" meta={`${lengthSeconds}s`} onClear={() => setUrl(null)} />
            </Card>
          ) : null}

          {planText ? (
            <Card
              title="Composition plan"
              description="Edit the sections, then compose with the plan instead of the prompt."
              actions={
                <Toggle label="Use plan" checked={usePlan} onChange={setUsePlan} />
              }
            >
              <textarea
                className="nx-textarea min-h-[280px] font-mono text-xs"
                value={planText}
                onChange={(e) => setPlanText(e.target.value)}
                spellCheck={false}
              />
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Settings">
            <div className="space-y-4">
              <ModelPicker family="music" value={modelId} onChange={setModelId} />
              <Slider
                label="Length"
                value={lengthSeconds}
                min={10}
                max={300}
                step={5}
                onChange={setLengthSeconds}
                format={(v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`}
                hint="Maximum 5 minutes per generation."
              />
              <Toggle
                label="Instrumental only"
                checked={instrumental}
                onChange={setInstrumental}
                hint="Drops the vocal line even if the prompt asks for one."
              />
            </div>
          </Card>

          <Card title="Licensing">
            <p className="text-xs leading-relaxed text-fg-dim">
              Generated music is royalty-free. Commercial use requires a Starter plan or above on the upstream account.
              Output is 44.1 kHz at 128–192 kbps.
            </p>
          </Card>

          <Card title="Request body">
            <JsonView
              data={{
                prompt: usePlan ? undefined : prompt,
                composition_plan: usePlan ? "<edited plan>" : undefined,
                music_length_ms: usePlan ? undefined : lengthSeconds * 1000,
                model_id: modelId,
                force_instrumental: instrumental,
              }}
              maxHeight={200}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
