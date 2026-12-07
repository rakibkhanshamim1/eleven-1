import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const body = await readJson<{ name?: string }>(req);
  const data = await getJson(`/v1/convai/agents/${encodeURIComponent(id)}/duplicate`, {
    method: "POST",
    json: body.name ? { name: body.name } : {},
  });
  return NextResponse.json(data ?? {});
});
