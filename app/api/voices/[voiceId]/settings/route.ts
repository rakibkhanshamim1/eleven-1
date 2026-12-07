import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ voiceId: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { voiceId } = await ctx.params;
  return NextResponse.json((await getJson(`/v1/voices/${encodeURIComponent(voiceId)}/settings`)) ?? {});
});

/** Persist the sliders as this voice's defaults. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const { voiceId } = await ctx.params;
  const body = await readJson(req);
  await getJson(`/v1/voices/${encodeURIComponent(voiceId)}/settings/edit`, { method: "POST", json: body });
  return NextResponse.json({ ok: true });
});
