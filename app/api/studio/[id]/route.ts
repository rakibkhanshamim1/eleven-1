import { NextResponse } from "next/server";
import { getJsonFirst } from "@/lib/eleven";
import { handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const data = await getJsonFirst([`/v1/studio/projects/${encodeURIComponent(id)}`, `/v1/projects/${encodeURIComponent(id)}`]);
  return NextResponse.json(data ?? {});
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  await getJsonFirst(
    [`/v1/studio/projects/${encodeURIComponent(id)}`, `/v1/projects/${encodeURIComponent(id)}`],
    { method: "DELETE" },
  );
  return NextResponse.json({ ok: true });
});
