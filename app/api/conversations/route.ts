import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler, pickParams } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  const params = pickParams(req, [
    "agent_id", "cursor", "page_size", "call_successful", "call_start_before_unix",
    "call_start_after_unix", "user_id",
  ]);
  if (!params.page_size) params.page_size = 30;
  return NextResponse.json((await getJson("/v1/convai/conversations", { query: params })) ?? { conversations: [] });
});
