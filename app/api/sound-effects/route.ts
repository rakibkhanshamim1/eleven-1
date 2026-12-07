import { serverConfig } from "@/lib/config";
import { clean, handler, proxyBinaryFirst, readJson } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface SfxBody {
  text: string;
  model_id?: string;
  output_format?: string;
  duration_seconds?: number | null;
  loop?: boolean;
  prompt_influence?: number;
}

export const POST = handler(async (req: Request) => {
  const body = await readJson<SfxBody>(req);
  const outputFormat = body.output_format || serverConfig.defaults.outputFormat;
  const payload = clean({
    text: body.text ?? "",
    model_id: body.model_id || serverConfig.defaults.sfxModel,
    duration_seconds: body.duration_seconds ?? undefined,
    loop: body.loop,
    prompt_influence: body.prompt_influence,
  });
  return proxyBinaryFirst(["/v1/sound-generation", "/v1/text-to-sound-effects/convert"], {
    method: "POST",
    json: payload,
    query: { output_format: outputFormat },
    filename: `nexplain-sfx.${extensionFor(outputFormat)}`,
  });
});
