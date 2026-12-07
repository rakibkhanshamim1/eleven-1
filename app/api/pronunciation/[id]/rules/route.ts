import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Adds rules, returning a new dictionary version id. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const body = await readJson<{ rules: Record<string, unknown>[] }>(req);
  const data = await getJson(`/v1/pronunciation-dictionaries/${encodeURIComponent(id)}/add-rules`, {
    method: "POST",
    json: { rules: body.rules ?? [] },
  });
  return NextResponse.json(data ?? {});
});

/** Removes rules by the strings they match. */
export const DELETE = handler(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const body = await readJson<{ rule_strings: string[] }>(req);
  const data = await getJson(`/v1/pronunciation-dictionaries/${encodeURIComponent(id)}/remove-rules`, {
    method: "POST",
    json: { rule_strings: body.rule_strings ?? [] },
  });
  return NextResponse.json(data ?? {});
});
