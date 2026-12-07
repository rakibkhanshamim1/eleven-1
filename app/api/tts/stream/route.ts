import { serverConfig } from "@/lib/config";
import { loggingQuery } from "@/lib/eleven";
import { clean, handler, proxyBinary, readJson } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";
import type { TtsBody } from "../route";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Chunked audio stream — first bytes arrive before generation finishes. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<TtsBody>(req);
  const voiceId = body.voice_id || serverConfig.defaults.voiceId;
  const outputFormat = body.output_format || serverConfig.defaults.outputFormat;
  const payload = clean({
    text: body.text ?? "",
    model_id: body.model_id || serverConfig.defaults.ttsModel,
    language_code: body.language_code,
    voice_settings: body.voice_settings,
    seed: body.seed,
    apply_text_normalization: body.apply_text_normalization,
  });
  return proxyBinary(`/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream`, {
    method: "POST",
    json: payload,
    query: { output_format: outputFormat, ...loggingQuery() },
    filename: `nexplain-stream.${extensionFor(outputFormat)}`,
  });
});
