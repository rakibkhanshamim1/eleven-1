import { handler, proxyBinary } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  return proxyBinary(`/v1/convai/conversations/${encodeURIComponent(id)}/audio`, {
    filename: `conversation-${id}.mp3`,
  });
});
