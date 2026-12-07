"use client";

import { useState } from "react";
import { apiSend, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, CopyButton, Field, JsonView, PageHeader, Select } from "@/components/ui";
import { IconCode, IconPlay } from "@/components/icons";

interface PlaygroundResponse {
  status: number;
  contentType: string;
  elapsedMs: number;
  requestId?: string | null;
  body?: unknown;
  binary?: boolean;
  byteLength?: number;
  base64?: string;
}

const PRESETS: { label: string; method: string; path: string; body?: string }[] = [
  { label: "List voices (v2)", method: "GET", path: "/v2/voices" },
  { label: "List models", method: "GET", path: "/v1/models" },
  { label: "User subscription", method: "GET", path: "/v1/user/subscription" },
  { label: "Character usage", method: "GET", path: "/v1/usage/character-stats" },
  { label: "Shared voices", method: "GET", path: "/v1/shared-voices" },
  { label: "History", method: "GET", path: "/v1/history" },
  { label: "Pronunciation dictionaries", method: "GET", path: "/v1/pronunciation-dictionaries" },
  { label: "Agents", method: "GET", path: "/v1/convai/agents" },
  { label: "Conversations", method: "GET", path: "/v1/convai/conversations" },
  { label: "Studio projects", method: "GET", path: "/v1/studio/projects" },
  { label: "Default voice settings", method: "GET", path: "/v1/voices/settings/default" },
  {
    label: "Text to speech",
    method: "POST",
    path: "/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM",
    body: JSON.stringify({ text: "Hello from the NExplain playground.", model_id: "eleven_multilingual_v2" }, null, 2),
  },
  {
    label: "Create agent",
    method: "POST",
    path: "/v1/convai/agents/create",
    body: JSON.stringify(
      { name: "Playground agent", conversation_config: { agent: { prompt: { prompt: "You are helpful." } } } },
      null,
      2,
    ),
  },
];

export default function PlaygroundStudio() {
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("/v2/voices");
  const [queryText, setQueryText] = useState("page_size=10");
  const [bodyText, setBodyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<PlaygroundResponse | null>(null);

  function parseQuery(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const pair of queryText.split("&")) {
      const [k, ...rest] = pair.split("=");
      if (!k.trim()) continue;
      out[k.trim()] = rest.join("=").trim();
    }
    return out;
  }

  async function send() {
    setBusy(true);
    setError(null);
    setResponse(null);
    try {
      let body: unknown;
      if (method !== "GET" && bodyText.trim()) {
        try {
          body = JSON.parse(bodyText);
        } catch {
          throw new Error("The request body is not valid JSON.");
        }
      }
      setResponse(await apiSend<PlaygroundResponse>("/playground", { method, path, query: parseQuery(), body }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const curl = [
    `curl -X ${method} '${"https://api.elevenlabs.io"}${path}${queryText ? `?${queryText}` : ""}' \\`,
    `  -H 'xi-api-key: $ELEVENLABS_API_KEY' \\`,
    method !== "GET" ? `  -H 'content-type: application/json' \\` : null,
    method !== "GET" && bodyText.trim() ? `  -d '${bodyText.replace(/\n\s*/g, "")}'` : null,
  ]
    .filter(Boolean)
    .join("\n")
    .replace(/\\$/, "");

  const audioSrc =
    response?.binary && response.base64 ? `data:${response.contentType};base64,${response.base64}` : null;

  return (
    <>
      <PageHeader
        icon={<IconCode />}
        title="API Playground"
        subtitle="Call any endpoint through the server-side proxy. Your key stays in .env.local and never reaches the browser."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Card title="Request">
            <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
              <Field label="Method">
                <Select
                  value={method}
                  onChange={setMethod}
                  options={["GET", "POST", "PATCH", "PUT", "DELETE"].map((m) => ({ value: m, label: m }))}
                />
              </Field>
              <Field label="Path" hint="Must start with /v1/ or /v2/.">
                <input className="nx-input font-mono" value={path} onChange={(e) => setPath(e.target.value)} />
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Query string" hint="key=value&key2=value2">
                <input className="nx-input font-mono" value={queryText} onChange={(e) => setQueryText(e.target.value)} />
              </Field>
            </div>
            {method !== "GET" ? (
              <div className="mt-4">
                <Field label="JSON body">
                  <textarea
                    className="nx-textarea min-h-[180px] font-mono text-xs"
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    spellCheck={false}
                    placeholder='{ "text": "Hello" }'
                  />
                </Field>
              </div>
            ) : null}
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={send} disabled={busy}>
                {busy ? "Sending…" : <><IconPlay width={14} height={14} /> Send request</>}
              </button>
            </div>
          </Card>

          {error ? <Alert title="Request failed">{error}</Alert> : null}

          {response ? (
            <Card
              title="Response"
              description={`${response.status} · ${response.contentType || "unknown type"} · ${response.elapsedMs} ms${
                response.requestId ? ` · request ${response.requestId}` : ""
              }`}
              actions={
                <Badge tone={response.status < 300 ? "good" : "warn"}>{response.status}</Badge>
              }
            >
              {response.binary ? (
                <div className="space-y-3">
                  <p className="text-sm text-fg-muted">
                    Binary response — {(response.byteLength ?? 0).toLocaleString()} bytes of {response.contentType}.
                  </p>
                  {audioSrc && response.contentType.startsWith("audio") ? (
                    <>
                      <audio controls src={audioSrc} />
                      <a className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" href={audioSrc} download="playground-audio">
                        Download
                      </a>
                    </>
                  ) : null}
                </div>
              ) : (
                <JsonView data={response.body} maxHeight={520} />
              )}
            </Card>
          ) : null}

          <Card title="Equivalent curl" actions={<CopyButton text={curl} label="Copy curl" />}>
            <pre className="overflow-auto rounded-[10px] border border-line bg-sunken p-4 font-mono text-[11px] leading-relaxed text-fg-muted">
              {curl}
            </pre>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Presets">
            <div className="space-y-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="block w-full rounded-[9px] border border-line bg-sunken px-3 py-2 text-left text-xs transition hover:border-line-strong"
                  onClick={() => {
                    setMethod(p.method);
                    setPath(p.path);
                    setQueryText("");
                    setBodyText(p.body ?? "");
                  }}
                >
                  <span className="font-mono text-[10px] text-accent-400">{p.method}</span>{" "}
                  <span className="text-fg-soft">{p.label}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] text-fg-faint">{p.path}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card title="Safety rails">
            <ul className="space-y-2 text-xs leading-relaxed text-fg-dim">
              <li>• Only <code className="font-mono text-fg-muted">/v1/</code> and <code className="font-mono text-fg-muted">/v2/</code> paths are proxied.</li>
              <li>• Binary responses come back base64-encoded so you can still audition them here.</li>
              <li>• Set <code className="font-mono text-fg-muted">NEXPLAIN_READ_ONLY=1</code> in .env.local to block every write.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
