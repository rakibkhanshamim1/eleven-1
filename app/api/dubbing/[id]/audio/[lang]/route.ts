import { handler, proxyBinary } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string; lang: string }> }) => {
  const { id, lang } = await ctx.params;
  return proxyBinary(`/v1/dubbing/${encodeURIComponent(id)}/audio/${encodeURIComponent(lang)}`, {
    filename: `dub-${lang}.mp4`,
  });
});
