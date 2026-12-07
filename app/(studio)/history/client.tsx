"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDelete, apiGet, dateLabel, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, EmptyState, Field, JsonView, Loading, PageHeader } from "@/components/ui";
import { IconClock, IconRefresh, IconTrash, IconDownload } from "@/components/icons";

interface HistoryItem {
  history_item_id: string;
  text?: string;
  voice_id?: string;
  voice_name?: string;
  model_id?: string;
  date_unix?: number;
  character_count_change_from?: number;
  character_count_change_to?: number;
  content_type?: string;
  state?: string;
  source?: string;
  settings?: Record<string, unknown>;
}

export default function HistoryStudio() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspect, setInspect] = useState<HistoryItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ history: HistoryItem[] }>("/history", {
        page_size: 50,
        search: search.trim() || undefined,
      });
      setItems(data.history ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(id: string) {
    if (!confirm("Delete this generation from history?")) return;
    try {
      await apiDelete(`/history/${id}`);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function downloadSelected() {
    if (!selectedIds.length) return;
    try {
      const res = await fetch("/api/history/download", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ history_item_ids: selectedIds }),
      });
      if (!res.ok) throw new Error(`Download failed with ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = selectedIds.length > 1 ? "nexplain-history.zip" : "nexplain-history.mp3";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <>
      <PageHeader
        icon={<IconClock />}
        title="History"
        subtitle="Every generation made with this API key — replay it, download it, or delete it."
        actions={
          <>
            <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
              <IconRefresh width={15} height={15} /> Refresh
            </button>
            <button type="button" className="nx-btn-primary" onClick={() => void downloadSelected()} disabled={!selectedIds.length}>
              <IconDownload width={15} height={15} /> Download {selectedIds.length || ""}
            </button>
          </>
        }
      />

      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="Search">
            <input
              className="nx-input"
              value={search}
              placeholder="Search the generated text…"
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void load();
              }}
            />
          </Field>
          <div className="flex items-end">
            <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
              Search
            </button>
          </div>
        </div>
      </Card>

      {error ? <div className="mb-5"><Alert title="History error">{error}</Alert></div> : null}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing generated yet">
          Generate something in Text to Speech or Sound Effects and it will appear here.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const chars =
              (item.character_count_change_to ?? 0) - (item.character_count_change_from ?? 0);
            return (
              <div key={item.history_item_id} className="nx-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <label className="flex min-w-0 flex-1 items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-[var(--color-accent-500)]"
                      checked={selectedIds.includes(item.history_item_id)}
                      onChange={() => toggle(item.history_item_id)}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-fg-soft">{item.text || "(no text)"}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-fg-faint">
                        {item.voice_name ? <span className="nx-chip">{item.voice_name}</span> : null}
                        {item.model_id ? <span className="nx-chip">{item.model_id}</span> : null}
                        {item.source ? <Badge>{item.source}</Badge> : null}
                        <span>{dateLabel(item.date_unix)}</span>
                        {chars > 0 ? <span>· {chars.toLocaleString()} chars</span> : null}
                        {item.state ? <span>· {item.state}</span> : null}
                      </span>
                    </span>
                  </label>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
                      href={`/api/history/${item.history_item_id}/audio`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconDownload width={13} height={13} /> Audio
                    </a>
                    <button
                      type="button"
                      className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
                      onClick={() => setInspect(inspect?.history_item_id === item.history_item_id ? null : item)}
                    >
                      Details
                    </button>
                    <button type="button" className="nx-btn-danger !px-2 !py-1.5 !text-xs" onClick={() => void remove(item.history_item_id)}>
                      <IconTrash width={13} height={13} />
                    </button>
                  </div>
                </div>
                <audio className="mt-3" controls src={`/api/history/${item.history_item_id}/audio`} preload="none" />
                {inspect?.history_item_id === item.history_item_id ? (
                  <div className="mt-3">
                    <JsonView data={item} maxHeight={260} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
