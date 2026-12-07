"use client";

import { useEffect, useState } from "react";
import { apiGet, errorMessage } from "@/lib/client";
import { MODELS } from "@/lib/catalog";
import { Alert, Badge, Card, CopyButton, JsonView, Loading, PageHeader, Tabs } from "@/components/ui";
import { IconCode, IconRefresh } from "@/components/icons";

interface LiveModel {
  model_id: string;
  name?: string;
  description?: string;
  can_do_text_to_speech?: boolean;
  can_do_voice_conversion?: boolean;
  can_use_style?: boolean;
  can_use_speaker_boost?: boolean;
  requires_alpha_access?: boolean;
  max_characters_request_free_user?: number;
  max_characters_request_subscribed_user?: number;
  languages?: { language_id: string; name: string }[];
  concurrency_group?: string;
}

const FAMILY_LABELS: Record<string, string> = {
  tts: "Text to Speech",
  sts: "Voice Changer",
  stt: "Speech to Text",
  ttv: "Voice Design",
  sfx: "Sound Effects",
  music: "Music",
  realtime: "Realtime agents",
};

export default function ModelsStudio() {
  const [live, setLive] = useState<LiveModel[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState("catalog");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<LiveModel[]>("/models");
      setLive(Array.isArray(data) ? data : null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const families = [...new Set(MODELS.map((m) => m.family))];

  return (
    <>
      <PageHeader
        icon={<IconCode />}
        title="Models"
        subtitle="What each model is for, what it costs you in latency, and the exact ids to pass as model_id."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> Refresh live list
          </button>
        }
      />

      <Tabs
        tabs={[
          { id: "catalog", label: "Catalogue" },
          { id: "live", label: `Live from API${live ? ` (${live.length})` : ""}` },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="pt-6">
        {tab === "catalog" ? (
          <div className="space-y-8">
            {families.map((family) => (
              <section key={family}>
                <h2 className="mb-3 text-sm font-semibold text-fg">{FAMILY_LABELS[family] ?? family}</h2>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {MODELS.filter((m) => m.family === family).map((m) => (
                    <div key={m.id} className="nx-card flex flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-fg">{m.name}</p>
                        {m.badge ? (
                          <Badge tone={m.badge === "deprecated" ? "warn" : m.badge === "new" ? "new" : "good"}>
                            {m.badge}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-fg-dim">{m.blurb}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.latency ? <span className="nx-chip">{m.latency}</span> : null}
                        {m.languages ? <span className="nx-chip">{m.languages} languages</span> : null}
                        {m.charLimit ? <span className="nx-chip">{m.charLimit.toLocaleString()} chars</span> : null}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-muted pt-3">
                        <code className="truncate font-mono text-[11px] text-accent-400">{m.id}</code>
                        <CopyButton text={m.id} label="" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : null}

        {tab === "live" ? (
          loading ? (
            <Loading label="Asking the API which models your key can use…" />
          ) : error ? (
            <Alert title="Could not load the live model list">{error}</Alert>
          ) : !live?.length ? (
            <p className="text-sm text-fg-dim">The API returned no models.</p>
          ) : (
            <div className="space-y-4">
              {live.map((m) => (
                <Card key={m.model_id} title={m.name || m.model_id} description={m.description} actions={<CopyButton text={m.model_id} label="Copy id" />}>
                  <div className="flex flex-wrap gap-1.5">
                    <code className="nx-chip font-mono text-accent-400">{m.model_id}</code>
                    {m.can_do_text_to_speech ? <span className="nx-chip">text to speech</span> : null}
                    {m.can_do_voice_conversion ? <span className="nx-chip">voice conversion</span> : null}
                    {m.can_use_style ? <span className="nx-chip">style</span> : null}
                    {m.can_use_speaker_boost ? <span className="nx-chip">speaker boost</span> : null}
                    {m.requires_alpha_access ? <Badge tone="warn">alpha access</Badge> : null}
                    {m.concurrency_group ? <span className="nx-chip">{m.concurrency_group}</span> : null}
                    {m.max_characters_request_subscribed_user ? (
                      <span className="nx-chip">
                        {m.max_characters_request_subscribed_user.toLocaleString()} chars (paid)
                      </span>
                    ) : null}
                  </div>
                  {m.languages?.length ? (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs text-fg-dim">
                        {m.languages.length} languages
                      </summary>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.languages.map((l) => (
                          <span key={l.language_id} className="nx-chip">
                            {l.name} ({l.language_id})
                          </span>
                        ))}
                      </div>
                    </details>
                  ) : null}
                </Card>
              ))}
              <Card title="Raw response">
                <JsonView data={live} maxHeight={320} />
              </Card>
            </div>
          )
        ) : null}
      </div>
    </>
  );
}
