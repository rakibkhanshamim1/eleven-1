import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { ElevenError, getJson, loggingQuery } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 800;

const PASSTHROUGH = [
  "language_code", "secondary_language_codes", "numbers_format", "diarize", "num_speakers",
  "diarization_threshold", "detect_speaker_roles", "use_speaker_library", "infer_speaker_names",
  "timestamps_granularity", "tag_audio_events", "use_multi_channel", "multichannel_output_style",
  "entity_detection", "entity_redaction", "entity_redaction_mode", "keyterms", "no_verbatim",
  "transcript_edit", "temperature", "seed", "file_format", "additional_formats", "webhook",
  "webhook_id", "webhook_metadata", "source_url",
];

/** Scribe transcription. Accepts either an uploaded file or a `source_url`. */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const file = incoming.get("file");
  const sourceUrl = incoming.get("source_url");
  if (!(file instanceof Blob) && !sourceUrl) {
    throw new ElevenError("Provide either a `file` upload or a `source_url`", 400);
  }

  const form = new FormData();
  form.append("model_id", String(incoming.get("model_id") || serverConfig.defaults.sttModel));
  if (file instanceof Blob) form.append("file", file, (file as File).name || "audio.mp3");
  for (const key of PASSTHROUGH) {
    if (key === "source_url" && file instanceof Blob) continue;
    appendField(form, key, incoming.get(key));
  }

  const data = await getJson("/v1/speech-to-text", { method: "POST", form, query: loggingQuery() });
  return NextResponse.json(data ?? {});
});
