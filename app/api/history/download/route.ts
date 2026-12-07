import { handler, proxyBinary, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Bulk download: one item returns audio, several return a zip. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{ history_item_ids: string[]; output_format?: string }>(req);
  const many = (body.history_item_ids?.length ?? 0) > 1;
  return proxyBinary("/v1/history/download", {
    method: "POST",
    json: body,
    filename: many ? "nexplain-history.zip" : "nexplain-history.mp3",
  });
});
