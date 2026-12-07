import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getJsonFirst } from "@/lib/eleven";
import { clean, handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface DesignBody {
  voice_description: string;
  text?: string;
  model_id?: string;
  output_format?: string;
  auto_generate_text?: boolean;
  loudness?: number;
  guidance_scale?: number;
  seed?: number;
  quality?: number;
}

/** Returns several candidate voices as base64 audio previews. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<DesignBody>(req);
  const payload = clean({
    voice_description: body.voice_description,
    text: body.text,
    model_id: body.model_id || serverConfig.defaults.ttvModel,
    auto_generate_text: body.auto_generate_text,
    loudness: body.loudness,
    guidance_scale: body.guidance_scale,
    seed: body.seed,
    quality: body.quality,
  });
  const data = await getJsonFirst(
    ["/v1/text-to-voice/design", "/v1/text-to-voice/create-previews"],
    { method: "POST", json: payload, query: { output_format: body.output_format || "mp3_44100_128" } },
  );
  return NextResponse.json(data ?? {});
});
