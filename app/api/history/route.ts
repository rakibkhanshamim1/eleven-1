import { handler, pickParams, proxyJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  const params = pickParams(req, ["page_size", "start_after_history_item_id", "voice_id", "search", "source"]);
  if (!params.page_size) params.page_size = 30;
  return proxyJson("/v1/history", params);
});
