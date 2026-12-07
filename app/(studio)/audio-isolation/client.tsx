"use client";

import { useState } from "react";
import { apiBinary, bytes, errorMessage } from "@/lib/client";
import { costForSeconds, formatUsd } from "@/lib/pricing";
import { Alert, AudioResult, Card, FileDrop, GeneratingBars, PageHeader, useObjectUrl } from "@/components/ui";
import { IconFilter, IconPlay } from "@/components/icons";
import { MicRecorder } from "@/components/recorder";

export default function AudioIsolationStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useObjectUrl();
  const [sourceUrl, setSourceUrl] = useObjectUrl();

  function pick(f: File | null) {
    setFile(f);
    setSourceUrl(f);
  }

  async function run() {
    if (!file) {
      setError("Upload or record some audio first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("audio", file);
      const res = await apiBinary("/audio-isolation", form);
      setUrl(res.blob);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconFilter />}
        title="Voice Isolator"
        subtitle="Strip music, traffic, room noise and hiss. Keep the voice, ready for dialogue editing."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Noisy audio" description="Files up to 500 MB or one hour.">
            <FileDrop file={file} onFile={pick} hint="MP3, WAV, M4A, MP4, MOV, WEBM…" />
            <div className="mt-3">
              <MicRecorder onRecorded={pick} />
            </div>
            {sourceUrl ? (
              <div className="mt-4">
                <p className="nx-label">Before</p>
                <audio controls src={sourceUrl} preload="metadata" />
              </div>
            ) : null}
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={run} disabled={busy || !file}>
                {busy ? "Isolating…" : <><IconPlay width={14} height={14} /> Isolate voice</>}
              </button>
            </div>
          </Card>

          {busy ? <Card><GeneratingBars /></Card> : null}
          {error ? <Alert title="Isolation failed">{error}</Alert> : null}
          {url ? (
            <Card title="After">
              <AudioResult
                url={url}
                filename="nexplain-isolated.mp3"
                meta={file ? `${file.name} · ${bytes(file.size)}` : undefined}
                onClear={() => setUrl(null)}
              />
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="Pricing">
            <p className="text-xs leading-relaxed text-fg-dim">
              Billed per minute of source audio. One minute costs {formatUsd(costForSeconds("isolator", 60) ?? 0)} at
              list price.
            </p>
          </Card>
          <Card title="Tips">
            <ul className="space-y-2 text-xs leading-relaxed text-fg-dim">
              <li>• Isolation works on the whole file — trim before uploading to save credits.</li>
              <li>• Run it before Speech to Text on noisy field recordings; accuracy improves noticeably.</li>
              <li>• Run it before Voice Changer so the model is not asked to re-voice background music.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
