import { serverConfig } from "@/lib/config";
import { loggingQuery } from "@/lib/eleven";
import { clean, handler, proxyBinaryFirst, readJson } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface DialogueBody {
  inputs: { text: string; voice_id: string }[];
  model_id?: string;
  output_format?: string;
  language_code?: string;
  seed?: number;
  settings?: Record<string, unknown>;
  apply_text_normalization?: string;
}

/** Multi-speaker dialogue. Each input is one turn with its own voice. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<DialogueBody>(req);
  const outputFormat = body.output_format || serverConfig.defaults.outputFormat;
  const payload = clean({
    inputs: (body.inputs || []).filter((i) => i.text?.trim() && i.voice_id),
    model_id: body.model_id || "eleven_v3",
    language_code: body.language_code,
    seed: body.seed,
    settings: body.settings,
    apply_text_normalization: body.apply_text_normalization,
  });
  return proxyBinaryFirst(["/v1/text-to-dialogue", "/v1/text-to-dialogue/convert"], {
    method: "POST",
    json: payload,
    query: { output_format: outputFormat, ...loggingQuery() },
    filename: `nexplain-dialogue.${extensionFor(outputFormat)}`,
  });
});
