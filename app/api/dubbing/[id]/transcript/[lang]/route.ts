import { handler, proxyBinary, pickParams } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Returns the dubbed transcript as SRT (default) or WebVTT. */
export const GET = handler(async (req: Request, ctx: { params: Promise<{ id: string; lang: string }> }) => {
  const { id, lang } = await ctx.params;
  const params = pickParams(req, ["format_type"]);
  const format = String(params.format_type || "srt");
  return proxyBinary(
    `/v1/dubbing/${encodeURIComponent(id)}/transcript/${encodeURIComponent(lang)}`,
    { query: { format_type: format }, filename: `dub-${lang}.${format}` },
  );
});
