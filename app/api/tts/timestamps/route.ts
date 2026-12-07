import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getJson, loggingQuery } from "@/lib/eleven";
import { clean, handler, readJson } from "@/lib/route-helpers";
import type { TtsBody } from "../route";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Same as /api/tts but returns `{ audio_base64, alignment, normalized_alignment }`
 * so the UI can highlight characters as they are spoken.
 */
export const POST = handler(async (req: Request) => {
  const body = await readJson<TtsBody>(req);
  const voiceId = body.voice_id || serverConfig.defaults.voiceId;
  const payload = clean({
    text: body.text ?? "",
    model_id: body.model_id || serverConfig.defaults.ttsModel,
    language_code: body.language_code,
    voice_settings: body.voice_settings,
    seed: body.seed,
    apply_text_normalization: body.apply_text_normalization,
  });
  const data = await getJson(`/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps`, {
    method: "POST",
    json: payload,
    query: { output_format: body.output_format || serverConfig.defaults.outputFormat, ...loggingQuery() },
  });
  return NextResponse.json(data ?? {});
});
