import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  return NextResponse.json((await getJson(`/v1/pronunciation-dictionaries/${encodeURIComponent(id)}`)) ?? {});
});
