"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDelete, apiGet, apiSend, dateLabel, errorMessage } from "@/lib/client";
import { LANGUAGES } from "@/lib/catalog";
import {
  Alert, Badge, Card, CopyButton, EmptyState, Field, JsonView, Loading, PageHeader, Select, Slider, Tabs,
} from "@/components/ui";
import { IconChat, IconPlus, IconRefresh, IconTrash, IconCopy } from "@/components/icons";
import { VoicePicker } from "@/components/voice-picker";
import { AgentVoiceChat } from "@/components/agent-voice-chat";
import { KnowledgeBase } from "@/components/knowledge-base";

interface AgentSummary {
  agent_id: string;
  name?: string;
  tags?: string[];
  created_at_unix_secs?: number;
  access_info?: { role?: string };
}

interface AgentDetail {
  agent_id: string;
  name?: string;
  conversation_config?: {
    agent?: {
      prompt?: { prompt?: string; llm?: string; temperature?: number; max_tokens?: number };
      first_message?: string;
      language?: string;
    };
    tts?: { voice_id?: string; model_id?: string; stability?: number; speed?: number; similarity_boost?: number };
    asr?: { quality?: string; user_input_audio_format?: string };
    turn?: { turn_timeout?: number };
  };
  platform_settings?: Record<string, unknown>;
}

const LLMS = [
  "gemini-2.5-flash", "gemini-2.0-flash", "gpt-4o-mini", "gpt-4o", "gpt-4.1-mini",
  "claude-sonnet-4-5", "claude-haiku-4-5", "custom-llm",
];

const BLANK_PROMPT =
  "You are a friendly, concise support agent for NExplain, an AI audio platform. Answer in one or two sentences. If you do not know something, say so and offer to connect the caller to a human.";

export default function AgentsStudio({ defaultAgentId }: { defaultAgentId: string }) {
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(defaultAgentId);
  const [detail, setDetail] = useState<AgentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ agents: AgentSummary[] }>("/agents");
      setAgents(data.agents ?? []);
      if (!selectedId && data.agents?.length) setSelectedId(data.agents[0].agent_id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) return setDetail(null);
    setDetailLoading(true);
    try {
      setDetail(await apiGet<AgentDetail>(`/agents/${id}`));
    } catch (err) {
      setError(errorMessage(err));
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function remove(id: string, name?: string) {
    if (!confirm(`Delete agent “${name || id}”?`)) return;
    try {
      await apiDelete(`/agents/${id}`);
      setNotice("Agent deleted.");
      if (selectedId === id) setSelectedId("");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function duplicate(id: string, name?: string) {
    try {
      const res = await apiSend<{ agent_id?: string }>(`/agents/${id}/duplicate`, { name: `${name || "Agent"} copy` });
      setNotice(`Duplicated${res.agent_id ? ` as ${res.agent_id}` : ""}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconChat />}
        title="Agents"
        subtitle="Conversational voice agents: prompt, voice, language and turn-taking. Test them live in the browser."
        actions={
          <>
            <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
              <IconRefresh width={15} height={15} /> Refresh
            </button>
            <button type="button" className="nx-btn-primary" onClick={() => setCreating((v) => !v)}>
              <IconPlus width={15} height={15} /> New agent
            </button>
          </>
        }
      />

      {notice ? <div className="mb-5"><Alert tone="good">{notice}</Alert></div> : null}
      {error ? <div className="mb-5"><Alert title="Agents error">{error}</Alert></div> : null}

      {creating ? (
        <div className="mb-6">
          <CreateAgent
            onCreated={async (id, message) => {
              setCreating(false);
              setNotice(message);
              await load();
              setSelectedId(id);
            }}
          />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card title={`${agents.length} agents`}>
          {loading ? (
            <Loading />
          ) : agents.length === 0 ? (
            <EmptyState title="No agents yet">Create one above to get a phone-ready voice assistant.</EmptyState>
          ) : (
            <div className="space-y-2">
              {agents.map((a) => (
                <div
                  key={a.agent_id}
                  className={`rounded-[11px] border px-3 py-2.5 transition ${
                    selectedId === a.agent_id ? "border-accent-500/60 bg-accent-500/[0.06]" : "border-line bg-sunken"
                  }`}
                >
                  <button type="button" className="block w-full text-left" onClick={() => setSelectedId(a.agent_id)}>
                    <p className="truncate text-sm font-medium text-fg">{a.name || "Untitled agent"}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-fg-faint">{a.agent_id}</p>
                    {a.created_at_unix_secs ? (
                      <p className="mt-0.5 text-[11px] text-fg-faint">{dateLabel(a.created_at_unix_secs)}</p>
                    ) : null}
                  </button>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button type="button" className="nx-btn-ghost !px-2 !py-1 !text-[11px]" onClick={() => void duplicate(a.agent_id, a.name)}>
                      <IconCopy width={12} height={12} /> Duplicate
                    </button>
                    <button type="button" className="nx-btn-danger !px-2 !py-1 !text-[11px]" onClick={() => void remove(a.agent_id, a.name)}>
                      <IconTrash width={12} height={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-5">
          {!selectedId ? (
            <Card title="Select an agent">
              <p className="text-sm text-fg-dim">Pick an agent on the left, or create one, to configure and test it.</p>
            </Card>
          ) : detailLoading ? (
            <Card><Loading label="Loading agent…" /></Card>
          ) : detail ? (
            <>
              <AgentVoiceChat agentId={selectedId} agentName={detail.name} />
              <AgentEditor
                detail={detail}
                onSaved={async (message) => {
                  setNotice(message);
                  await loadDetail(selectedId);
                  await load();
                }}
              />
              <EmbedCard agentId={selectedId} />
              <KnowledgeBase />
            </>
          ) : (
            <Card title="Agent not found">
              <p className="text-sm text-fg-dim">
                No agent with id <code className="font-mono text-fg-muted">{selectedId}</code>. It may have been deleted,
                or the id in <code className="font-mono text-fg-muted">ELEVENLABS_AGENT_ID</code> is stale.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function CreateAgent({ onCreated }: { onCreated: (id: string, message: string) => Promise<void> }) {
  const [name, setName] = useState("Support agent");
  const [prompt, setPrompt] = useState(BLANK_PROMPT);
  const [firstMessage, setFirstMessage] = useState("Hi! You've reached NExplain support. What can I help you with?");
  const [llm, setLlm] = useState(LLMS[0]);
  const [temperature, setTemperature] = useState(0.4);
  const [language, setLanguage] = useState("en");
  const [voiceId, setVoiceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) return setError("Give the agent a name.");
    setBusy(true);
    setError(null);
    try {
      const res = await apiSend<{ agent_id?: string }>("/agents", {
        name: name.trim(),
        conversation_config: {
          agent: {
            prompt: { prompt, llm, temperature },
            first_message: firstMessage,
            language,
          },
          tts: voiceId ? { voice_id: voiceId } : undefined,
        },
      });
      if (!res.agent_id) throw new Error("The API did not return an agent id.");
      await onCreated(res.agent_id, `Created “${name.trim()}”.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="New agent" description="The prompt is the agent's whole personality. Be explicit about tone and limits.">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Name">
            <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="System prompt">
            <textarea className="nx-textarea min-h-[160px]" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </Field>
          <Field label="First message" hint="Spoken as soon as the call connects.">
            <textarea className="nx-textarea min-h-[70px]" value={firstMessage} onChange={(e) => setFirstMessage(e.target.value)} />
          </Field>
        </div>
        <div className="space-y-4">
          <Field label="LLM">
            <Select value={llm} onChange={setLlm} options={LLMS.map((m) => ({ value: m, label: m }))} />
          </Field>
          <Slider label="Temperature" value={temperature} onChange={setTemperature} hint="Lower is more predictable." />
          <Field label="Language">
            <Select value={language} onChange={setLanguage} options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))} />
          </Field>
          <VoicePicker label="Voice" value={voiceId} onChange={setVoiceId} allowEmpty />
        </div>
      </div>
      {error ? <div className="mt-4"><Alert title="Could not create the agent">{error}</Alert></div> : null}
      <div className="mt-5 border-t border-line pt-4">
        <button type="button" className="nx-btn-primary" onClick={submit} disabled={busy}>
          {busy ? "Creating…" : "Create agent"}
        </button>
      </div>
    </Card>
  );
}

function AgentEditor({ detail, onSaved }: { detail: AgentDetail; onSaved: (message: string) => Promise<void> }) {
  const agent = detail.conversation_config?.agent;
  const tts = detail.conversation_config?.tts;
  const [name, setName] = useState(detail.name ?? "");
  const [prompt, setPrompt] = useState(agent?.prompt?.prompt ?? "");
  const [firstMessage, setFirstMessage] = useState(agent?.first_message ?? "");
  const [llm, setLlm] = useState(agent?.prompt?.llm ?? LLMS[0]);
  const [temperature, setTemperature] = useState(agent?.prompt?.temperature ?? 0.4);
  const [language, setLanguage] = useState(agent?.language ?? "en");
  const [voiceId, setVoiceId] = useState(tts?.voice_id ?? "");
  const [stability, setStability] = useState(tts?.stability ?? 0.5);
  const [speed, setSpeed] = useState(tts?.speed ?? 1);
  const [tab, setTab] = useState("brain");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await apiSend(
        `/agents/${detail.agent_id}`,
        {
          name,
          conversation_config: {
            agent: { prompt: { prompt, llm, temperature }, first_message: firstMessage, language },
            tts: { ...(voiceId ? { voice_id: voiceId } : {}), stability, speed },
          },
        },
        "PATCH",
      );
      await onSaved("Agent updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="Configuration"
      description={detail.agent_id}
      actions={<CopyButton text={detail.agent_id} label="Copy ID" />}
    >
      <Tabs
        tabs={[
          { id: "brain", label: "Brain" },
          { id: "voice", label: "Voice" },
          { id: "raw", label: "Raw config" },
        ]}
        active={tab}
        onChange={setTab}
      />
      <div className="pt-4">
        {tab === "brain" ? (
          <div className="space-y-4">
            <Field label="Name">
              <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="System prompt">
              <textarea className="nx-textarea min-h-[180px]" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            </Field>
            <Field label="First message">
              <textarea className="nx-textarea min-h-[70px]" value={firstMessage} onChange={(e) => setFirstMessage(e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="LLM">
                <Select value={llm} onChange={setLlm} options={LLMS.map((m) => ({ value: m, label: m }))} />
              </Field>
              <Field label="Language">
                <Select value={language} onChange={setLanguage} options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))} />
              </Field>
            </div>
            <Slider label="Temperature" value={temperature} onChange={setTemperature} />
          </div>
        ) : null}

        {tab === "voice" ? (
          <div className="space-y-4">
            <VoicePicker label="Agent voice" value={voiceId} onChange={setVoiceId} allowEmpty />
            <Slider label="Stability" value={stability} onChange={setStability} />
            <Slider label="Speed" value={speed} min={0.7} max={1.2} step={0.01} onChange={setSpeed} format={(v) => `${v.toFixed(2)}×`} />
          </div>
        ) : null}

        {tab === "raw" ? <JsonView data={detail} /> : null}
      </div>

      {error ? <div className="mt-4"><Alert title="Save failed">{error}</Alert></div> : null}

      <div className="mt-5 border-t border-line pt-4">
        <button type="button" className="nx-btn-primary" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save agent"}
        </button>
      </div>
    </Card>
  );
}

function EmbedCard({ agentId }: { agentId: string }) {
  const snippet = `<elevenlabs-convai agent-id="${agentId}"></elevenlabs-convai>
<script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>`;
  return (
    <Card title="Embed on your site" description="Drop this into any page to get the floating call button.">
      <pre className="overflow-auto rounded-[10px] border border-line bg-sunken p-4 font-mono text-[11px] leading-relaxed text-fg-muted">
        {snippet}
      </pre>
      <div className="mt-3 flex items-center gap-2">
        <CopyButton text={snippet} label="Copy snippet" />
        <Badge>Requires the agent to be public, or an allowed origin</Badge>
      </div>
    </Card>
  );
}
