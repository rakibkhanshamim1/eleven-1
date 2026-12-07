import { NextResponse } from "next/server";
import { getJsonFirst } from "@/lib/eleven";
import { handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Kicks off rendering of the whole project. */
export const POST = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const data = await getJsonFirst(
    [`/v1/studio/projects/${encodeURIComponent(id)}/convert`, `/v1/projects/${encodeURIComponent(id)}/convert`],
    { method: "POST", json: {} },
  );
  return NextResponse.json(data ?? { ok: true });
});
