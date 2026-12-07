import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getJsonFirst } from "@/lib/eleven";
import { clean, handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Builds an editable composition plan (sections, instruments) before rendering. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{ prompt: string; music_length_ms?: number; model_id?: string }>(req);
  const data = await getJsonFirst(["/v1/music/plan", "/v1/music/composition-plan"], {
    method: "POST",
    json: clean({
      prompt: body.prompt,
      music_length_ms: body.music_length_ms,
      model_id: body.model_id || serverConfig.defaults.musicModel,
    }),
  });
  return NextResponse.json(data ?? {});
});
