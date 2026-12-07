import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  return NextResponse.json((await getJson(`/v1/speech-to-text/transcripts/${encodeURIComponent(id)}`)) ?? {});
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  await getJson(`/v1/speech-to-text/transcripts/${encodeURIComponent(id)}`, { method: "DELETE" });
  return NextResponse.json({ ok: true });
});
