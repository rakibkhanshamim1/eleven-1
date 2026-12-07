import { serverConfig } from "@/lib/config";
import { loggingQuery } from "@/lib/eleven";
import { clean, handler, proxyBinary, readJson } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export interface TtsBody {
  text: string;
  voice_id?: string;
  model_id?: string;
  output_format?: string;
  language_code?: string;
  seed?: number;
  previous_text?: string;
  next_text?: string;
  apply_text_normalization?: "auto" | "on" | "off";
  use_pvc_as_ivc?: boolean;
  pronunciation_dictionary_locators?: { pronunciation_dictionary_id: string; version_id?: string }[];
  voice_settings?: Record<string, unknown>;
}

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
    previous_text: body.previous_text,
    next_text: body.next_text,
    apply_text_normalization: body.apply_text_normalization,
    use_pvc_as_ivc: body.use_pvc_as_ivc,
    pronunciation_dictionary_locators: body.pronunciation_dictionary_locators?.length
      ? body.pronunciation_dictionary_locators
      : undefined,
  });

  return proxyBinary(`/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: "POST",
    json: payload,
    query: { output_format: outputFormat, ...loggingQuery() },
    filename: `nexplain-speech.${extensionFor(outputFormat)}`,
  });
});
