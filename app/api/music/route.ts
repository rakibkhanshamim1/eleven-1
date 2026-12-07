import { serverConfig } from "@/lib/config";
import { clean, handler, proxyBinaryFirst, readJson } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 800;

interface MusicBody {
  prompt?: string;
  composition_plan?: unknown;
  music_length_ms?: number;
  model_id?: string;
  output_format?: string;
  force_instrumental?: boolean;
}

export const POST = handler(async (req: Request) => {
  const body = await readJson<MusicBody>(req);
  const outputFormat = body.output_format || "mp3_44100_128";
  const payload = clean({
    prompt: body.composition_plan ? undefined : body.prompt,
    composition_plan: body.composition_plan,
    music_length_ms: body.music_length_ms,
    model_id: body.model_id || serverConfig.defaults.musicModel,
    force_instrumental: body.force_instrumental,
  });
  return proxyBinaryFirst(["/v1/music", "/v1/music/compose"], {
    method: "POST",
    json: payload,
    query: { output_format: outputFormat },
    filename: `nexplain-music.${extensionFor(outputFormat)}`,
  });
});
