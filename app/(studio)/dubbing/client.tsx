"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiDelete, apiForm, apiGet, dateLabel, errorMessage } from "@/lib/client";
import { DUBBING_LANGUAGES } from "@/lib/catalog";
import { costForSeconds, formatUsd } from "@/lib/pricing";
import { useLocalList } from "@/lib/use-local-list";
import {
  Alert, Badge, Card, EmptyState, Field, FileDrop, PageHeader, Select, Slider, Toggle, Loading,
} from "@/components/ui";
import { IconGlobe, IconPlay, IconRefresh, IconTrash, IconDownload } from "@/components/icons";

interface Job {
  dubbing_id: string;
  name: string;
  target_lang: string;
  source_lang: string;
  createdAt: string;
  status?: string;
  error?: string | null;
}

interface DubMeta {
  dubbing_id?: string;
  name?: string;
  status?: string;
  target_languages?: string[];
  error?: string | null;
}

export default function DubbingStudio() {
  const { items: jobs, ready, add, update, remove } = useLocalList<Job>("nx.dubbing.jobs");
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [name, setName] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("es");
  const [numSpeakers, setNumSpeakers] = useState("");
  const [watermark, setWatermark] = useState(false);
  const [dropBackground, setDropBackground] = useState(false);
  const [profanityFilter, setProfanityFilter] = useState(false);
  const [highestResolution, setHighestResolution] = useState(false);
  const [disableVoiceCloning, setDisableVoiceCloning] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshAll = useCallback(async () => {
    const pending = jobs.filter((j) => j.status !== "dubbed" && j.status !== "failed");
    for (const job of pending) {
      try {
        const meta = await apiGet<DubMeta>(`/dubbing/${job.dubbing_id}`);
        if (meta.status && meta.status !== job.status) {
          update((j) => j.dubbing_id === job.dubbing_id, { status: meta.status, error: meta.error ?? null });
        }
      } catch {
        /* keep the previous status */
      }
    }
  }, [jobs, update]);

  useEffect(() => {
    if (!ready) return;
    void refreshAll();
    pollRef.current = setInterval(() => void refreshAll(), 15000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [ready, refreshAll]);

  async function start() {
    if (!file && !sourceUrl.trim()) {
      setError("Upload a video or audio file, or paste a URL.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      if (file) form.append("file", file);
      else form.append("source_url", sourceUrl.trim());
      form.append("target_lang", targetLang);
      if (sourceLang !== "auto") form.append("source_lang", sourceLang);
      if (name.trim()) form.append("name", name.trim());
      if (numSpeakers) form.append("num_speakers", numSpeakers);
      form.append("watermark", String(watermark));
      form.append("drop_background_audio", String(dropBackground));
      form.append("use_profanity_filter", String(profanityFilter));
      form.append("highest_resolution", String(highestResolution));
      form.append("disable_voice_cloning", String(disableVoiceCloning));
      if (startTime > 0) form.append("start_time", String(startTime));
      if (endTime > 0) form.append("end_time", String(endTime));

      const res = await apiForm<{ dubbing_id: string; expected_duration_sec?: number }>("/dubbing", form);
      add({
        dubbing_id: res.dubbing_id,
        name: name.trim() || file?.name || sourceUrl,
        target_lang: targetLang,
        source_lang: sourceLang,
        createdAt: new Date().toISOString(),
        status: "dubbing",
      });
      setNotice(
        `Job ${res.dubbing_id} started${res.expected_duration_sec ? ` — about ${Math.ceil(res.expected_duration_sec / 60)} minutes` : ""}. It will appear below as it progresses.`,
      );
      setFile(null);
      setSourceUrl("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function destroy(job: Job) {
    try {
      await apiDelete(`/dubbing/${job.dubbing_id}`);
    } catch {
      /* it may already be gone upstream */
    }
    remove((j) => j.dubbing_id === job.dubbing_id);
  }

  const langOptions = [
    { value: "auto", label: "Auto-detect" },
    ...DUBBING_LANGUAGES.map((l) => ({ value: l.code, label: `${l.name} (${l.code})` })),
  ];

  return (
    <>
      <PageHeader
        icon={<IconGlobe />}
        title="Dubbing"
        subtitle="Translate video and audio into another language while keeping each speaker's voice, timing and emotion."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void refreshAll()}>
            <IconRefresh width={15} height={15} /> Refresh status
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Source" description="Video or audio up to 1 GB, or a URL (YouTube, TikTok, direct link).">
            <FileDrop
              file={file}
              onFile={(f) => {
                setFile(f);
                if (f) setSourceUrl("");
              }}
              accept="audio/*,video/*"
              hint="MP4, MOV, WEBM, MP3, WAV…"
            />
            <div className="mt-4 space-y-4">
              <Field label="…or a media URL">
                <input
                  className="nx-input"
                  value={sourceUrl}
                  placeholder="https://www.youtube.com/watch?v=…"
                  onChange={(e) => {
                    setSourceUrl(e.target.value);
                    if (e.target.value) setFile(null);
                  }}
                />
              </Field>
              <Field label="Project name">
                <input
                  className="nx-input"
                  value={name}
                  placeholder="Launch keynote — Spanish"
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={start} disabled={busy}>
                {busy ? "Uploading…" : <><IconPlay width={14} height={14} /> Start dubbing</>}
              </button>
              <span className="text-xs text-fg-faint">
                Billed per source minute per target language · {formatUsd(costForSeconds("dub-v1", 60) ?? 0)}/min without
                watermark
              </span>
            </div>
          </Card>

          {error ? <Alert title="Could not start the job">{error}</Alert> : null}
          {notice ? <Alert tone="good" title="Job queued">{notice}</Alert> : null}

          <Card title="Jobs" description="Stored in this browser. Dubbing runs server-side and survives a refresh.">
            {!ready ? (
              <Loading />
            ) : jobs.length === 0 ? (
              <EmptyState title="No dubbing jobs yet">
                Start one above. Jobs typically take about as long as the source media.
              </EmptyState>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <JobRow key={job.dubbing_id} job={job} onDelete={() => void destroy(job)} />
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Languages">
            <div className="space-y-4">
              <Field label="Source language">
                <Select value={sourceLang} onChange={setSourceLang} options={langOptions} />
              </Field>
              <Field label="Target language">
                <Select
                  value={targetLang}
                  onChange={setTargetLang}
                  options={DUBBING_LANGUAGES.map((l) => ({ value: l.code, label: `${l.name} (${l.code})` }))}
                />
              </Field>
              <Field label="Speakers" hint="Leave blank for automatic detection.">
                <input
                  className="nx-input"
                  inputMode="numeric"
                  value={numSpeakers}
                  placeholder="auto"
                  onChange={(e) => setNumSpeakers(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
            </div>
          </Card>

          <Card title="Options">
            <div className="space-y-4">
              <Toggle label="Watermark" checked={watermark} onChange={setWatermark} hint="Cheaper per minute." />
              <Toggle label="Drop background audio" checked={dropBackground} onChange={setDropBackground} hint="Removes music and ambience." />
              <Toggle label="Profanity filter" checked={profanityFilter} onChange={setProfanityFilter} />
              <Toggle label="Highest resolution" checked={highestResolution} onChange={setHighestResolution} />
              <Toggle
                label="Disable voice cloning"
                checked={disableVoiceCloning}
                onChange={setDisableVoiceCloning}
                hint="Uses stock voices instead of matching the original speakers."
              />
            </div>
          </Card>

          <Card title="Trim">
            <div className="space-y-4">
              <Slider label="Start" value={startTime} min={0} max={600} step={1} onChange={setStartTime} format={(v) => `${v}s`} />
              <Slider
                label="End"
                value={endTime}
                min={0}
                max={600}
                step={1}
                onChange={setEndTime}
                format={(v) => (v === 0 ? "end of file" : `${v}s`)}
              />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function JobRow({ job, onDelete }: { job: Job; onDelete: () => void }) {
  const done = job.status === "dubbed";
  const failed = job.status === "failed";
  return (
    <div className="rounded-[12px] border border-line bg-sunken p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{job.name}</p>
          <p className="mt-0.5 font-mono text-[11px] text-fg-faint">{job.dubbing_id}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={done ? "good" : failed ? "warn" : "accent"}>{job.status ?? "queued"}</Badge>
          <button type="button" className="nx-btn-danger !px-2 !py-1 !text-xs" onClick={onDelete}>
            <IconTrash width={13} height={13} />
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs text-fg-faint">
        {job.source_lang === "auto" ? "auto" : job.source_lang} → {job.target_lang} · {dateLabel(job.createdAt)}
      </p>
      {failed && job.error ? <p className="mt-2 text-xs text-rose-400">{job.error}</p> : null}
      {done ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
            href={`/api/dubbing/${job.dubbing_id}/audio/${job.target_lang}`}
            target="_blank"
            rel="noreferrer"
          >
            <IconDownload width={13} height={13} /> Dubbed media
          </a>
          <a
            className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
            href={`/api/dubbing/${job.dubbing_id}/transcript/${job.target_lang}?format_type=srt`}
            target="_blank"
            rel="noreferrer"
          >
            SRT
          </a>
          <a
            className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
            href={`/api/dubbing/${job.dubbing_id}/transcript/${job.target_lang}?format_type=webvtt`}
            target="_blank"
            rel="noreferrer"
          >
            WebVTT
          </a>
        </div>
      ) : null}
    </div>
  );
}
