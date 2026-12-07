import { NextResponse } from "next/server";
import { getJsonFirst } from "@/lib/eleven";
import { clean, handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Saves a designed preview into the workspace as a real voice. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{
    voice_name: string;
    voice_description: string;
    generated_voice_id: string;
    labels?: Record<string, string>;
    played_not_selected_voice_ids?: string[];
  }>(req);
  const data = await getJsonFirst(
    ["/v1/text-to-voice", "/v1/text-to-voice/create-voice-from-preview"],
    {
      method: "POST",
      json: clean({
        voice_name: body.voice_name,
        voice_description: body.voice_description,
        generated_voice_id: body.generated_voice_id,
        labels: body.labels,
        played_not_selected_voice_ids: body.played_not_selected_voice_ids,
      }),
    },
  );
  return NextResponse.json(data ?? {});
});
