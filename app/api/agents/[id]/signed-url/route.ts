import { NextResponse } from "next/server";
import { getJsonFirst } from "@/lib/eleven";
import { handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/**
 * Short-lived WebSocket URL so the browser can open a realtime voice session
 * without ever seeing the API key.
 */
export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const data = await getJsonFirst<Record<string, unknown>>(
    ["/v1/convai/conversation/get-signed-url", "/v1/convai/conversation/token"],
    { query: { agent_id: id } },
  );
  return NextResponse.json(data ?? {});
});
