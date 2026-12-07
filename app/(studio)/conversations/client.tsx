"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDelete, apiGet, dateLabel, duration, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, EmptyState, Field, JsonView, Loading, PageHeader, Select, Tabs } from "@/components/ui";
import { IconClock, IconRefresh, IconTrash, IconDownload } from "@/components/icons";

interface ConversationSummary {
  conversation_id: string;
  agent_id?: string;
  agent_name?: string;
  start_time_unix_secs?: number;
  call_duration_secs?: number;
  message_count?: number;
  status?: string;
  call_successful?: string;
}

interface Turn {
  role?: string;
  message?: string | null;
  time_in_call_secs?: number;
}

interface ConversationDetail {
  conversation_id: string;
  agent_id?: string;
  status?: string;
  transcript?: Turn[];
  metadata?: Record<string, unknown>;
  analysis?: Record<string, unknown>;
}

export default function ConversationsStudio() {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agentId, setAgentId] = useState("");
  const [successFilter, setSuccessFilter] = useState("");
  const [selected, setSelected] = useState<ConversationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [tab, setTab] = useState("transcript");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ conversations: ConversationSummary[] }>("/conversations", {
        agent_id: agentId.trim() || undefined,
        call_successful: successFilter || undefined,
      });
      setItems(data.conversations ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [agentId, successFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function open(id: string) {
    setDetailLoading(true);
    setTab("transcript");
    try {
      setSelected(await apiGet<ConversationDetail>(`/conversations/${id}`));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this conversation and its recording?")) return;
    try {
      await apiDelete(`/conversations/${id}`);
      if (selected?.conversation_id === id) setSelected(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconClock />}
        title="Conversations"
        subtitle="Every agent call: transcript, recording, duration and the analysis the platform ran on it."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> Refresh
          </button>
        }
      />

      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Agent id" hint="Leave blank for all agents.">
            <input className="nx-input" value={agentId} onChange={(e) => setAgentId(e.target.value)} placeholder="agent_…" />
          </Field>
          <Field label="Outcome">
            <Select
              value={successFilter}
              onChange={setSuccessFilter}
              placeholder="Any"
              options={[
                { value: "success", label: "Successful" },
                { value: "failure", label: "Failed" },
                { value: "unknown", label: "Unknown" },
              ]}
            />
          </Field>
          <div className="flex items-end">
            <button type="button" className="nx-btn-primary w-full" onClick={() => void load()}>
              Apply
            </button>
          </div>
        </div>
      </Card>

      {error ? <div className="mb-5"><Alert title="Conversations error">{error}</Alert></div> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title={`${items.length} conversations`}>
          {loading ? (
            <Loading />
          ) : items.length === 0 ? (
            <EmptyState title="No conversations recorded">Start a call from the Agents page and it will show up here.</EmptyState>
          ) : (
            <div className="space-y-2.5">
              {items.map((c) => (
                <div
                  key={c.conversation_id}
                  className={`rounded-[11px] border px-3.5 py-3 ${
                    selected?.conversation_id === c.conversation_id
                      ? "border-accent-500/60 bg-accent-500/[0.06]"
                      : "border-line bg-sunken"
                  }`}
                >
                  <button type="button" className="block w-full text-left" onClick={() => void open(c.conversation_id)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-fg">{c.agent_name || c.agent_id || "Agent"}</span>
                      {c.call_successful ? (
                        <Badge tone={c.call_successful === "success" ? "good" : c.call_successful === "failure" ? "warn" : "neutral"}>
                          {c.call_successful}
                        </Badge>
                      ) : null}
                      {c.status ? <Badge>{c.status}</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-fg-faint">
                      {dateLabel(c.start_time_unix_secs)} · {duration(c.call_duration_secs)} ·{" "}
                      {c.message_count ?? 0} messages
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-fg-faint">{c.conversation_id}</p>
                  </button>
                  <div className="mt-2 flex items-center gap-1.5">
                    <a
                      className="nx-btn-ghost !px-2 !py-1 !text-[11px]"
                      href={`/api/conversations/${c.conversation_id}/audio`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconDownload width={12} height={12} /> Recording
                    </a>
                    <button type="button" className="nx-btn-danger !px-2 !py-1 !text-[11px]" onClick={() => void remove(c.conversation_id)}>
                      <IconTrash width={12} height={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div>
          {detailLoading ? (
            <Card><Loading label="Loading transcript…" /></Card>
          ) : selected ? (
            <Card title="Conversation" description={selected.conversation_id}>
              <Tabs
                tabs={[
                  { id: "transcript", label: "Transcript" },
                  { id: "analysis", label: "Analysis" },
                  { id: "metadata", label: "Metadata" },
                ]}
                active={tab}
                onChange={setTab}
              />
              <div className="pt-4">
                {tab === "transcript" ? (
                  (selected.transcript ?? []).length ? (
                    <div className="max-h-[520px] space-y-2 overflow-y-auto">
                      {(selected.transcript ?? []).map((t, i) => (
                        <div
                          key={i}
                          className={`max-w-[88%] rounded-[12px] px-3 py-2 text-sm ${
                            t.role === "user" ? "ml-auto bg-accent-500/15 text-fg" : "bg-sunken text-fg-soft"
                          }`}
                        >
                          <span className="mb-0.5 block text-[10px] uppercase tracking-wide text-fg-faint">
                            {t.role ?? "agent"}
                            {t.time_in_call_secs !== undefined ? ` · ${t.time_in_call_secs.toFixed(1)}s` : ""}
                          </span>
                          {t.message || <em className="text-fg-faint">(no text)</em>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-fg-faint">No transcript on this conversation.</p>
                  )
                ) : null}
                {tab === "analysis" ? <JsonView data={selected.analysis ?? {}} /> : null}
                {tab === "metadata" ? <JsonView data={selected.metadata ?? {}} /> : null}
              </div>
            </Card>
          ) : (
            <Card title="Transcript">
              <p className="text-sm text-fg-dim">Select a conversation to read its transcript and analysis.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
