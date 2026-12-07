import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { clean, handler, pickParams, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  const params = pickParams(req, ["page_size", "search", "cursor", "sort_by", "sort_direction"]);
  if (!params.page_size) params.page_size = 50;
  return NextResponse.json((await getJson("/v1/convai/agents", { query: params })) ?? { agents: [] });
});

/**
 * Creates a conversational agent. `conversation_config` holds the prompt, LLM,
 * first message, TTS voice and ASR settings.
 */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{
    name?: string;
    conversation_config?: Record<string, unknown>;
    platform_settings?: Record<string, unknown>;
    tags?: string[];
  }>(req);
  const data = await getJson("/v1/convai/agents/create", {
    method: "POST",
    json: clean({
      name: body.name,
      conversation_config: body.conversation_config ?? {},
      platform_settings: body.platform_settings,
      tags: body.tags?.length ? body.tags : undefined,
    }),
  });
  return NextResponse.json(data ?? {});
});
