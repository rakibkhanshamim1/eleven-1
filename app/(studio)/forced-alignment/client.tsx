"use client";

import { useState } from "react";
import { apiForm, errorMessage } from "@/lib/client";
import { Alert, Card, FileDrop, JsonView, Loading, PageHeader, Tabs, CopyButton } from "@/components/ui";
import { IconAlign, IconPlay } from "@/components/icons";

interface AlignWord {
  text: string;
  start: number;
  end: number;
  loss?: number;
}

interface AlignResult {
  characters?: { text: string; start: number; end: number }[];
  words?: AlignWord[];
  loss?: number;
}

export default function ForcedAlignmentStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AlignResult | null>(null);
  const [tab, setTab] = useState("words");

  async function run() {
    if (!file) return setError("Upload the audio file.");
    if (!text.trim()) return setError("Paste the exact transcript of that audio.");
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("text", text);
      setResult(await apiForm<AlignResult>("/forced-alignment", form));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const srt = result?.words?.length ? toSrt(result.words) : "";

  return (
    <>
      <PageHeader
        icon={<IconAlign />}
        title="Forced Alignment"
        subtitle="You already know what was said. This tells you exactly when each word was said — for captions, karaoke and lip sync."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Audio">
            <FileDrop file={file} onFile={setFile} hint="The recording to align against" />
          </Card>

          <Card title="Known transcript" description="Must match the audio word for word.">
            <textarea
              className="nx-textarea min-h-[180px]"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the script exactly as it was spoken…"
            />
            <div className="mt-5 border-t border-line pt-4">
              <button type="button" className="nx-btn-primary" onClick={run} disabled={busy}>
                {busy ? "Aligning…" : <><IconPlay width={14} height={14} /> Align</>}
              </button>
            </div>
          </Card>

          {busy ? <Card><Loading label="Matching words to waveform…" /></Card> : null}
          {error ? <Alert title="Alignment failed">{error}</Alert> : null}

          {result ? (
            <Card
              title="Alignment"
              description={result.loss !== undefined ? `Alignment loss ${result.loss.toFixed(4)} (lower is better)` : undefined}
              actions={srt ? <CopyButton text={srt} label="Copy SRT" /> : null}
            >
              <Tabs
                tabs={[
                  { id: "words", label: "Words" },
                  { id: "srt", label: "SRT" },
                  { id: "raw", label: "Raw JSON" },
                ]}
                active={tab}
                onChange={setTab}
              />
              <div className="pt-4">
                {tab === "words" ? (
                  <div className="max-h-[420px] overflow-auto rounded-[10px] border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-sunken text-fg-dim">
                        <tr>
                          <th className="px-3 py-2 font-medium">Word</th>
                          <th className="px-3 py-2 font-medium">Start</th>
                          <th className="px-3 py-2 font-medium">End</th>
                          <th className="px-3 py-2 font-medium">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-fg-muted">
                        {(result.words ?? []).map((w, i) => (
                          <tr key={i} className="border-t border-muted">
                            <td className="px-3 py-1.5">{w.text}</td>
                            <td className="px-3 py-1.5">{w.start.toFixed(3)}</td>
                            <td className="px-3 py-1.5">{w.end.toFixed(3)}</td>
                            <td className="px-3 py-1.5">{(w.end - w.start).toFixed(3)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {tab === "srt" ? (
                  <pre className="max-h-[420px] overflow-auto rounded-[10px] border border-line bg-sunken p-4 font-mono text-[11px] leading-relaxed text-fg-muted">
                    {srt || "No words returned."}
                  </pre>
                ) : null}
                {tab === "raw" ? <JsonView data={result} /> : null}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card title="How it differs from Speech to Text">
            <p className="text-xs leading-relaxed text-fg-dim">
              Speech to Text guesses the words. Forced alignment is given the words and only solves for timing, so it is
              far more accurate when you already have a script — dubbing scripts, audiobooks, lyric videos.
            </p>
          </Card>
          <Card title="Field reference">
            <ul className="space-y-2 text-xs leading-relaxed text-fg-dim">
              <li><code className="font-mono text-fg-muted">words[].start/end</code> — seconds from the start of the file.</li>
              <li><code className="font-mono text-fg-muted">loss</code> — how well the text matched. High values usually mean the transcript is wrong.</li>
              <li><code className="font-mono text-fg-muted">characters[]</code> — character-level timings for karaoke-style highlighting.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function stamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/** Groups words into ~10-word caption lines. */
function toSrt(words: AlignWord[]): string {
  const lines: AlignWord[][] = [];
  for (let i = 0; i < words.length; i += 10) lines.push(words.slice(i, i + 10));
  return lines
    .map((group, i) => {
      const start = group[0].start;
      const end = group[group.length - 1].end;
      return `${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${group.map((w) => w.text).join(" ")}\n`;
    })
    .join("\n");
}
