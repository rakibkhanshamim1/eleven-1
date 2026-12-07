"use client";

import { useCallback, useEffect, useState } from "react";
import { apiForm, apiGet, dateLabel, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, EmptyState, Field, FileDrop, Loading, Select } from "./ui";
import { IconPlus, IconRefresh } from "./icons";

interface Document {
  id: string;
  name?: string;
  type?: string;
  metadata?: { created_at_unix_secs?: number; size_bytes?: number };
  access_info?: { role?: string };
}

/** Documents an agent can retrieve from during a call. */
export function KnowledgeBase() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<"url" | "text" | "file">("url");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ documents: Document[] }>("/knowledge-base");
      setDocs(data.documents ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      if (name.trim()) form.append("name", name.trim());
      if (mode === "url") {
        if (!url.trim()) throw new Error("Enter a URL to crawl.");
        form.append("url", url.trim());
      } else if (mode === "text") {
        if (!text.trim()) throw new Error("Paste the text to index.");
        form.append("text", text);
      } else {
        if (!file) throw new Error("Choose a document.");
        form.append("file", file);
      }
      await apiForm("/knowledge-base", form);
      setNotice("Document added. Attach it to an agent from its knowledge base settings.");
      setUrl("");
      setText("");
      setFile(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="Knowledge base"
      description="Pages, documents and pasted text your agents can quote from."
      actions={
        <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => void load()}>
          <IconRefresh width={13} height={13} /> Refresh
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Source">
          <Select
            value={mode}
            onChange={(v) => setMode(v as typeof mode)}
            options={[
              { value: "url", label: "Crawl a URL" },
              { value: "text", label: "Paste text" },
              { value: "file", label: "Upload a document" },
            ]}
          />
        </Field>
        <Field label="Name" hint="Optional label shown in the list.">
          <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Refund policy" />
        </Field>
      </div>

      <div className="mt-4">
        {mode === "url" ? (
          <Field label="URL">
            <input className="nx-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://docs.example.com/refunds" />
          </Field>
        ) : null}
        {mode === "text" ? (
          <Field label="Text">
            <textarea className="nx-textarea min-h-[120px]" value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
        ) : null}
        {mode === "file" ? <FileDrop file={file} onFile={setFile} accept=".pdf,.txt,.docx,.html,.epub" hint="PDF, TXT, DOCX, HTML, EPUB" /> : null}
      </div>

      {error ? <div className="mt-4"><Alert title="Knowledge base error">{error}</Alert></div> : null}
      {notice ? <div className="mt-4"><Alert tone="good">{notice}</Alert></div> : null}

      <div className="mt-4 border-t border-line pt-4">
        <button type="button" className="nx-btn-accent" onClick={add} disabled={busy}>
          <IconPlus width={14} height={14} /> {busy ? "Adding…" : "Add document"}
        </button>
      </div>

      <div className="mt-5">
        <p className="nx-label">{docs.length} documents</p>
        {loading ? (
          <Loading />
        ) : docs.length === 0 ? (
          <EmptyState title="No documents yet">Add a URL, some text or a file above.</EmptyState>
        ) : (
          <div className="space-y-2">
            {docs.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-sunken px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-fg">{d.name || d.id}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-fg-faint">{d.id}</p>
                </div>
                <div className="flex items-center gap-2">
                  {d.type ? <Badge>{d.type}</Badge> : null}
                  {d.metadata?.size_bytes ? (
                    <span className="text-[11px] text-fg-faint">{(d.metadata.size_bytes / 1024).toFixed(0)} KB</span>
                  ) : null}
                  {d.metadata?.created_at_unix_secs ? (
                    <span className="text-[11px] text-fg-faint">{dateLabel(d.metadata.created_at_unix_secs)}</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
