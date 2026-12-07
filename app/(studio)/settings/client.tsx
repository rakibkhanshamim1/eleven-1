"use client";

import { useEffect, useState } from "react";
import { apiGet, dateLabel, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, CopyButton, EmptyState, JsonView, Loading, PageHeader } from "@/components/ui";
import { IconCog, IconRefresh, IconKey } from "@/components/icons";

interface Health {
  app: string;
  configured: boolean;
  baseUrl: string;
  wsBaseUrl: string;
  readOnly: boolean;
  loggingDisabled: boolean;
  webhookSecretConfigured: boolean;
  defaultAgentId: string | null;
  keyHint: string | null;
  defaults: Record<string, string>;
}

interface WebhookEvent {
  id: string;
  receivedAt: string;
  type: string;
  verified: boolean;
  note?: string;
  payload: unknown;
}

const ENV_VARS: { name: string; required: boolean; what: string }[] = [
  { name: "ELEVENLABS_API_KEY", required: true, what: "The only required value. Every server-side call sends it as the xi-api-key header." },
  { name: "ELEVENLABS_API_BASE_URL", required: false, what: "Swap in a regional residency endpoint (EU, US, India) or a gateway." },
  { name: "ELEVENLABS_WS_BASE_URL", required: false, what: "WebSocket host for realtime streaming and agent calls." },
  { name: "ELEVENLABS_DEFAULT_VOICE_ID", required: false, what: "Voice preselected across the studio pages." },
  { name: "ELEVENLABS_DEFAULT_TTS_MODEL", required: false, what: "Default model_id for Text to Speech." },
  { name: "ELEVENLABS_DEFAULT_STT_MODEL", required: false, what: "Default Scribe model for transcription." },
  { name: "ELEVENLABS_DEFAULT_MUSIC_MODEL", required: false, what: "Default music model." },
  { name: "ELEVENLABS_DEFAULT_SFX_MODEL", required: false, what: "Default sound effects model." },
  { name: "ELEVENLABS_DEFAULT_STS_MODEL", required: false, what: "Default voice changer model." },
  { name: "ELEVENLABS_DEFAULT_TTV_MODEL", required: false, what: "Default voice design model." },
  { name: "ELEVENLABS_DEFAULT_OUTPUT_FORMAT", required: false, what: "Default audio container, bitrate and sample rate." },
  { name: "ELEVENLABS_AGENT_ID", required: false, what: "Agent preselected on the Agents page." },
  { name: "NEXT_PUBLIC_ELEVENLABS_AGENT_ID", required: false, what: "Same id, readable by the embed widget in the browser." },
  { name: "ELEVENLABS_WEBHOOK_SECRET", required: false, what: "HMAC secret used to verify incoming webhook deliveries." },
  { name: "ELEVENLABS_WEBHOOK_TOLERANCE_SECONDS", required: false, what: "How old a signed webhook timestamp may be." },
  { name: "ELEVENLABS_TIMEOUT_MS", required: false, what: "Upstream request timeout for long jobs." },
  { name: "ELEVENLABS_DISABLE_LOGGING", required: false, what: "Set to 1 for zero-retention generations (paid plans only)." },
  { name: "NEXPLAIN_READ_ONLY", required: false, what: "Set to 1 to reject every write and delete." },
  { name: "NEXT_PUBLIC_APP_NAME", required: false, what: "Product name in titles and metadata." },
  { name: "NEXT_PUBLIC_APP_URL", required: false, what: "Absolute base URL for OG tags and webhook instructions." },
  { name: "NEXT_PUBLIC_MAX_UPLOAD_MB", required: false, what: "Client-side guard before a big upload is attempted." },
  { name: "NEXT_PUBLIC_SHOW_COST_ESTIMATES", required: false, what: "Set to 0 to hide the price estimates in the UI." },
];

export default function SettingsStudio({ appUrl }: { appUrl: string }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [secretConfigured, setSecretConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [h, w] = await Promise.all([
        apiGet<Health>("/health"),
        apiGet<{ secretConfigured: boolean; events: WebhookEvent[] }>("/webhooks/elevenlabs").catch(() => null),
      ]);
      setHealth(h);
      if (w) {
        setEvents(w.events ?? []);
        setSecretConfigured(w.secretConfigured);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const webhookUrl = `${appUrl.replace(/\/$/, "")}/api/webhooks/elevenlabs`;

  return (
    <>
      <PageHeader
        icon={<IconCog />}
        title="Settings"
        subtitle="What is configured, what is missing, and where to put it."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> Refresh
          </button>
        }
      />

      {error ? <div className="mb-5"><Alert title="Could not read configuration">{error}</Alert></div> : null}

      {loading && !health ? (
        <Loading />
      ) : health ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">API key</p>
              <p className="mt-1.5 flex items-center gap-2 text-lg font-semibold text-fg">
                <IconKey width={16} height={16} className={health.configured ? "text-mint-400" : "text-amber-400"} />
                {health.configured ? "Connected" : "Missing"}
              </p>
              <p className="mt-1 font-mono text-xs text-fg-faint">{health.keyHint ?? "not set"}</p>
            </Card>
            <Card>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Endpoint</p>
              <p className="mt-1.5 truncate font-mono text-sm text-fg">{health.baseUrl}</p>
              <p className="mt-1 truncate font-mono text-xs text-fg-faint">{health.wsBaseUrl}</p>
            </Card>
            <Card>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Mode</p>
              <p className="mt-1.5 text-lg font-semibold text-fg">{health.readOnly ? "Read only" : "Read / write"}</p>
              <p className="mt-1 text-xs text-fg-faint">
                {health.loggingDisabled ? "Zero-retention generations" : "Upstream logging enabled"}
              </p>
            </Card>
            <Card>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Default agent</p>
              <p className="mt-1.5 truncate font-mono text-sm text-fg">{health.defaultAgentId ?? "none"}</p>
              <p className="mt-1 text-xs text-fg-faint">{secretConfigured ? "Webhook secret set" : "No webhook secret"}</p>
            </Card>
          </div>

          {!health.configured ? (
            <Alert tone="warn" title="Add your API key to finish setup">
              Open <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">.env.local</code> in the project
              root, paste the key after{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">ELEVENLABS_API_KEY=</code>, save, and
              restart <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">npm run dev</code>. Nothing
              else needs to change.
            </Alert>
          ) : null}

          <Card title="Environment variables" description="Everything NExplain reads. Only the first one is required.">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-fg-dim">
                  <tr className="border-b border-line">
                    <th className="pb-2 pr-4 text-[11px] font-medium uppercase tracking-wide">Variable</th>
                    <th className="pb-2 pr-4 text-[11px] font-medium uppercase tracking-wide">Required</th>
                    <th className="pb-2 text-[11px] font-medium uppercase tracking-wide">What it does</th>
                  </tr>
                </thead>
                <tbody>
                  {ENV_VARS.map((v) => (
                    <tr key={v.name} className="border-b border-muted align-top">
                      <td className="py-2.5 pr-4">
                        <code className="font-mono text-xs text-accent-400">{v.name}</code>
                      </td>
                      <td className="py-2.5 pr-4">
                        {v.required ? <Badge tone="warn">required</Badge> : <Badge>optional</Badge>}
                      </td>
                      <td className="py-2.5 text-xs leading-relaxed text-fg-dim">{v.what}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Resolved defaults" description="What the studio pages preselect right now.">
            <JsonView data={health.defaults} maxHeight={240} />
          </Card>

          <Card
            title="Webhooks"
            description="Point ElevenLabs at this URL to receive async job results."
            actions={<CopyButton text={webhookUrl} label="Copy URL" />}
          >
            <pre className="overflow-auto rounded-[10px] border border-line bg-sunken p-3 font-mono text-[11px] text-fg-muted">
              POST {webhookUrl}
            </pre>
            <p className="mt-3 text-xs leading-relaxed text-fg-dim">
              Deliveries are verified with HMAC SHA-256 over{" "}
              <code className="font-mono text-fg-muted">{"{timestamp}.{raw body}"}</code> using{" "}
              <code className="font-mono text-fg-muted">ELEVENLABS_WEBHOOK_SECRET</code>. Without a secret, deliveries are
              accepted but marked unverified — fine locally, not in production.
            </p>
            <div className="mt-4">
              <p className="nx-label">Recent deliveries (in-memory, cleared on restart)</p>
              {events.length === 0 ? (
                <EmptyState title="Nothing received yet">
                  Trigger an async job — a Speech to Text request with a webhook, or an agent post-call — and it will
                  appear here.
                </EmptyState>
              ) : (
                <div className="space-y-2">
                  {events.map((e) => (
                    <div key={e.id} className="rounded-[10px] border border-line bg-sunken p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge tone={e.verified ? "good" : "warn"}>{e.verified ? "verified" : "unverified"}</Badge>
                          <span className="font-mono text-xs text-fg-soft">{e.type}</span>
                        </div>
                        <span className="text-[11px] text-fg-faint">{dateLabel(e.receivedAt)}</span>
                      </div>
                      {e.note ? <p className="mt-1 text-[11px] text-fg-faint">{e.note}</p> : null}
                      <button
                        type="button"
                        className="nx-btn-ghost mt-2 !px-2.5 !py-1 !text-[11px]"
                        onClick={() => setExpanded(expanded === e.id ? null : e.id)}
                      >
                        {expanded === e.id ? "Hide payload" : "Show payload"}
                      </button>
                      {expanded === e.id ? (
                        <div className="mt-2">
                          <JsonView data={e.payload} maxHeight={240} />
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card title="Where the key lives">
            <ul className="space-y-2 text-xs leading-relaxed text-fg-dim">
              <li>• The key is read only in <code className="font-mono text-fg-muted">lib/config.ts</code>, which is imported exclusively by server code.</li>
              <li>• Browser requests go to <code className="font-mono text-fg-muted">/api/*</code> route handlers in this app; those add the header and forward upstream.</li>
              <li>• Realtime agent calls use a short-lived signed WebSocket URL, so the browser still never sees the key.</li>
              <li>• <code className="font-mono text-fg-muted">.env.local</code> is in <code className="font-mono text-fg-muted">.gitignore</code>, so it will not be committed.</li>
            </ul>
          </Card>
        </div>
      ) : null}
    </>
  );
}
