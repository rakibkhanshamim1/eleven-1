import { NextResponse } from "next/server";
import { ElevenError, getJson } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 800;

const FIELDS = [
  "name", "source_url", "source_lang", "target_lang", "num_speakers", "watermark",
  "start_time", "end_time", "highest_resolution", "drop_background_audio", "use_profanity_filter",
  "dubbing_studio", "disable_voice_cloning", "mode", "csv_fps",
];

/** Starts a dubbing job from an upload or a URL (YouTube, TikTok, direct link). */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const file = incoming.get("file");
  const sourceUrl = incoming.get("source_url");
  if (!(file instanceof Blob) && !sourceUrl) {
    throw new ElevenError("Provide either a `file` upload or a `source_url`", 400);
  }
  if (!incoming.get("target_lang")) throw new ElevenError("`target_lang` is required", 400);

  const form = new FormData();
  if (file instanceof Blob) form.append("file", file, (file as File).name || "video.mp4");
  for (const key of FIELDS) {
    if (key === "source_url" && file instanceof Blob) continue;
    appendField(form, key, incoming.get(key));
  }
  const csv = incoming.get("csv_file");
  if (csv instanceof Blob) form.append("csv_file", csv, (csv as File).name || "transcript.csv");

  const data = await getJson("/v1/dubbing", { method: "POST", form });
  return NextResponse.json(data ?? {});
});
