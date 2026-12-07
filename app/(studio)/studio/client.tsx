"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDelete, apiForm, apiGet, apiSend, dateLabel, errorMessage } from "@/lib/client";
import { LANGUAGES } from "@/lib/catalog";
import {
  Alert, Badge, Card, EmptyState, Field, FileDrop, JsonView, Loading, PageHeader, Select, Toggle,
} from "@/components/ui";
import { IconLayers, IconPlus, IconRefresh, IconTrash, IconPlay } from "@/components/icons";
import { VoicePicker } from "@/components/voice-picker";
import { ModelPicker } from "@/components/pickers";

interface Project {
  project_id: string;
  name?: string;
  state?: string;
  create_date_unix?: number;
  title?: string;
  author?: string;
  language?: string;
  can_be_downloaded?: boolean;
  volume_normalization?: boolean;
}

export default function StudioProjects({
  defaultVoiceId,
  defaultModelId,
}: {
  defaultVoiceId: string;
  defaultModelId: string;
}) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [inspect, setInspect] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ projects: Project[] }>("/studio");
      setProjects(data.projects ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(id: string, name?: string) {
    if (!confirm(`Delete project “${name || id}”?`)) return;
    try {
      await apiDelete(`/studio/${id}`);
      setNotice("Project deleted.");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function convert(id: string) {
    try {
      await apiSend(`/studio/${id}/convert`, {});
      setNotice("Conversion started. Refresh in a minute to see the new state.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconLayers />}
        title="Studio Projects"
        subtitle="Long-form work — audiobooks, courses, narration — split into chapters with per-paragraph voices."
        actions={
          <>
            <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
              <IconRefresh width={15} height={15} /> Refresh
            </button>
            <button type="button" className="nx-btn-primary" onClick={() => setCreating((v) => !v)}>
              <IconPlus width={15} height={15} /> New project
            </button>
          </>
        }
      />

      {notice ? <div className="mb-5"><Alert tone="good">{notice}</Alert></div> : null}
      {error ? <div className="mb-5"><Alert title="Studio error">{error}</Alert></div> : null}

      {creating ? (
        <div className="mb-6">
          <CreateProject
            defaultVoiceId={defaultVoiceId}
            defaultModelId={defaultModelId}
            onCreated={async (message) => {
              setCreating(false);
              setNotice(message);
              await load();
            }}
          />
        </div>
      ) : null}

      {loading ? (
        <Loading />
      ) : projects.length === 0 ? (
        <EmptyState title="No projects yet">
          Create one from pasted text, a document or a URL. Studio keeps the structure so you can re-render a single
          chapter instead of the whole book.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => (
            <div key={p.project_id} className="nx-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-fg">{p.name || p.title || "Untitled project"}</p>
                    {p.state ? <Badge tone={p.state === "default" ? "neutral" : "accent"}>{p.state}</Badge> : null}
                    {p.can_be_downloaded ? <Badge tone="good">ready</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-fg-faint">
                    {[p.author, p.language, dateLabel(p.create_date_unix)].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-fg-faint">{p.project_id}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => void convert(p.project_id)}>
                    <IconPlay width={13} height={13} /> Convert
                  </button>
                  <button
                    type="button"
                    className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
                    onClick={async () => setInspect(await apiGet(`/studio/${p.project_id}`))}
                  >
                    Details
                  </button>
                  <button type="button" className="nx-btn-danger !px-2 !py-1.5 !text-xs" onClick={() => void remove(p.project_id, p.name)}>
                    <IconTrash width={13} height={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {inspect ? (
        <div className="mt-6">
          <Card title="Project detail" actions={<button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => setInspect(null)}>Close</button>}>
            <JsonView data={inspect} />
          </Card>
        </div>
      ) : null}
    </>
  );
}

function CreateProject({
  defaultVoiceId,
  defaultModelId,
  onCreated,
}: {
  defaultVoiceId: string;
  defaultModelId: string;
  onCreated: (message: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [source, setSource] = useState<"text" | "url" | "document">("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [titleVoice, setTitleVoice] = useState(defaultVoiceId);
  const [paragraphVoice, setParagraphVoice] = useState(defaultVoiceId);
  const [modelId, setModelId] = useState(defaultModelId);
  const [language, setLanguage] = useState("en");
  const [author, setAuthor] = useState("");
  const [quality, setQuality] = useState("standard");
  const [autoConvert, setAutoConvert] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) return setError("Give the project a name.");
    if (source === "text" && !text.trim()) return setError("Paste the text to narrate.");
    if (source === "url" && !url.trim()) return setError("Enter the article URL.");
    if (source === "document" && !file) return setError("Choose a document.");
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("name", name.trim());
      form.append("default_title_voice_id", titleVoice);
      form.append("default_paragraph_voice_id", paragraphVoice);
      form.append("default_model_id", modelId);
      form.append("language", language);
      form.append("quality_preset", quality);
      if (author.trim()) form.append("author", author.trim());
      if (autoConvert) form.append("auto_convert", "true");
      if (source === "text") form.append("text", text);
      if (source === "url") form.append("from_url", url.trim());
      if (source === "document" && file) form.append("from_document", file);

      await apiForm("/studio", form);
      await onCreated(`Created “${name.trim()}”.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="New Studio project">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Project name">
            <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="The Long Afternoon — Chapter 1" />
          </Field>
          <Field label="Source">
            <Select
              value={source}
              onChange={(v) => setSource(v as typeof source)}
              options={[
                { value: "text", label: "Pasted text" },
                { value: "url", label: "Article URL" },
                { value: "document", label: "Document upload" },
              ]}
            />
          </Field>
          {source === "text" ? (
            <Field label="Text">
              <textarea className="nx-textarea min-h-[180px]" value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
          ) : null}
          {source === "url" ? (
            <Field label="URL">
              <input className="nx-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/article" />
            </Field>
          ) : null}
          {source === "document" ? <FileDrop file={file} onFile={setFile} accept=".txt,.html,.epub,.pdf,.docx" hint="TXT, HTML, EPUB, PDF, DOCX" /> : null}
        </div>

        <div className="space-y-4">
          <VoicePicker label="Title voice" value={titleVoice} onChange={setTitleVoice} />
          <VoicePicker label="Body voice" value={paragraphVoice} onChange={setParagraphVoice} />
          <ModelPicker family="tts" value={modelId} onChange={setModelId} />
          <Field label="Language">
            <Select value={language} onChange={setLanguage} options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))} />
          </Field>
          <Field label="Author">
            <input className="nx-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
          </Field>
          <Field label="Quality preset">
            <Select
              value={quality}
              onChange={setQuality}
              options={[
                { value: "standard", label: "Standard" },
                { value: "high", label: "High" },
                { value: "highest", label: "Highest" },
                { value: "ultra", label: "Ultra" },
                { value: "ultra_lossless", label: "Ultra lossless" },
              ]}
            />
          </Field>
          <Toggle label="Convert immediately" checked={autoConvert} onChange={setAutoConvert} hint="Otherwise convert later from the list." />
        </div>
      </div>

      {error ? <div className="mt-4"><Alert title="Could not create the project">{error}</Alert></div> : null}

      <div className="mt-5 border-t border-line pt-4">
        <button type="button" className="nx-btn-primary" onClick={submit} disabled={busy}>
          {busy ? "Creating…" : "Create project"}
        </button>
      </div>
    </Card>
  );
}
