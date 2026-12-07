"use client";

import { useState } from "react";
import { apiBinary, errorMessage } from "@/lib/client";
import { extensionFor } from "@/lib/catalog";
import {
  Alert, AudioResult, Card, Field, GeneratingBars, JsonView, PageHeader, Select, useObjectUrl,
} from "@/components/ui";
import { IconUsers, IconPlay, IconPlus, IconTrash } from "@/components/icons";
import { VoicePicker, useVoices } from "@/components/voice-picker";
import { OutputFormatPicker } from "@/components/pickers";

interface Turn {
  key: string;
  voice_id: string;
  text: string;
}

const STARTER = [
  "[excited] Okay, so the deploy went out at four in the morning.",
  "[sighs] Of course it did. And nobody noticed until the graphs went flat?",
  "[laughs] Nobody noticed until the graphs went flat.",
];

export default function DialogueStudio({
  defaultVoiceId,
  defaultOutputFormat,
}: {
  defaultVoiceId: string;
  defaultOutputFormat: string;
}) {
  const { voices } = useVoices();
  const [turns, setTurns] = useState<Turn[]>(
    STARTER.map((text, i) => ({ key: `t${i}`, voice_id: defaultVoiceId, text })),
  );
  const [modelId, setModelId] = useState("eleven_v3");
  const [outputFormat, setOutputFormat] = useState(defaultOutputFormat);
  const [stability, setStability] = useState("0.5");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();

  const body = {
    inputs: turns.filter((t) => t.text.trim()).map((t) => ({ text: t.text, voice_id: t.voice_id })),
    model_id: modelId,
    output_format: outputFormat,
    settings: { stability: Number(stability) },
  };

  function update(key: string, patch: Partial<Turn>) {
    setTurns((prev) => prev.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  }

  function addTurn() {
    const lastOther = turns.length >= 2 ? turns[turns.length - 2].voice_id : defaultVoiceId;
    setTurns((prev) => [...prev, { key: `t${Date.now()}`, voice_id: lastOther, text: "" }]);
  }

  function move(index: number, delta: number) {
    setTurns((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function generate() {
    if (!body.inputs.length) {
      setError("Add at least one line of dialogue.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiBinary("/dialogue", body);
      setUrl(res.blob);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const totalChars = turns.reduce((n, t) => n + t.text.length, 0);

  return (
    <>
      <PageHeader
        icon={<IconUsers />}
        title="Text to Dialogue"
        subtitle="Write a scene, assign a voice to every line, and render it as one continuous multi-speaker take."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card
            title="Scene"
            description={`${turns.length} turns · ${totalChars.toLocaleString()} characters`}
            actions={
              <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={addTurn}>
                <IconPlus width={14} height={14} /> Add line
              </button>
            }
          >
            <div className="space-y-3">
              {turns.map((turn, i) => {
                const voice = voices.find((v) => v.voice_id === turn.voice_id);
                return (
                  <div key={turn.key} className="rounded-[12px] border border-line bg-sunken p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="nx-chip">Speaker {i + 1}</span>
                      <select
                        className="nx-select !w-auto !py-1 !text-xs"
                        value={turn.voice_id}
                        onChange={(e) => update(turn.key, { voice_id: e.target.value })}
                      >
                        {voices.length === 0 ? <option value={turn.voice_id}>{turn.voice_id}</option> : null}
                        {voices.map((v) => (
                          <option key={v.voice_id} value={v.voice_id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                      {voice?.labels?.accent ? <span className="text-xs text-fg-faint">{voice.labels.accent}</span> : null}
                      <span className="ml-auto flex items-center gap-1">
                        <button type="button" className="nx-btn-ghost !px-2 !py-1 !text-xs" onClick={() => move(i, -1)} disabled={i === 0}>
                          ↑
                        </button>
                        <button
                          type="button"
                          className="nx-btn-ghost !px-2 !py-1 !text-xs"
                          onClick={() => move(i, 1)}
                          disabled={i === turns.length - 1}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="nx-btn-danger !px-2 !py-1 !text-xs"
                          onClick={() => setTurns((prev) => prev.filter((t) => t.key !== turn.key))}
                          disabled={turns.length === 1}
                        >
                          <IconTrash width={13} height={13} />
                        </button>
                      </span>
                    </div>
                    <textarea
                      className="nx-textarea min-h-[64px]"
                      value={turn.text}
                      placeholder="What does this speaker say? Use [laughs], [whispers], [sighs] for delivery."
                      onChange={(e) => update(turn.key, { text: e.target.value })}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={generate} disabled={busy}>
                {busy ? "Rendering…" : <><IconPlay width={14} height={14} /> Render dialogue</>}
              </button>
            </div>
          </Card>

          {busy ? (
            <Card>
              <GeneratingBars />
            </Card>
          ) : null}
          {error ? <Alert title="Render failed">{error}</Alert> : null}
          {url ? (
            <Card title="Result">
              <AudioResult
                url={url}
                filename={`nexplain-dialogue.${extensionFor(outputFormat)}`}
                meta={`${body.inputs.length} turns`}
                onClear={() => setUrl(null)}
              />
            </Card>
          ) : null}
          <Card title="Request body">
            <JsonView data={body} maxHeight={240} />
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Settings">
            <div className="space-y-4">
              <Field label="Model" hint="Dialogue needs an Eleven v3 class model.">
                <Select
                  value={modelId}
                  onChange={setModelId}
                  options={[
                    { value: "eleven_v3", label: "Eleven v3" },
                    { value: "eleven_v3_conversational", label: "Eleven v3 Conversational" },
                    { value: "eleven_v4", label: "Eleven v4" },
                  ]}
                />
              </Field>
              <Field label="Stability" hint="0 = creative, 0.5 = natural, 1 = robust.">
                <Select
                  value={stability}
                  onChange={setStability}
                  options={[
                    { value: "0", label: "Creative (0.0)" },
                    { value: "0.5", label: "Natural (0.5)" },
                    { value: "1", label: "Robust (1.0)" },
                  ]}
                />
              </Field>
              <OutputFormatPicker value={outputFormat} onChange={setOutputFormat} />
            </div>
          </Card>

          <Card title="Default speaker">
            <VoicePicker
              label="Apply to new lines"
              value={turns[turns.length - 1]?.voice_id ?? defaultVoiceId}
              onChange={(id) => update(turns[turns.length - 1].key, { voice_id: id })}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
