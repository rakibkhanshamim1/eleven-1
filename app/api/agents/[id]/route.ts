import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  return NextResponse.json((await getJson(`/v1/convai/agents/${encodeURIComponent(id)}`)) ?? {});
});

export const PATCH = handler(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const body = await readJson(req);
  const data = await getJson(`/v1/convai/agents/${encodeURIComponent(id)}`, { method: "PATCH", json: body });
  return NextResponse.json(data ?? { ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  await getJson(`/v1/convai/agents/${encodeURIComponent(id)}`, { method: "DELETE" });
  return NextResponse.json({ ok: true });
});
