import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

type Ctx = { params: Promise<{ voiceId: string }> };

export const GET = handler(async (req: Request, ctx: Ctx) => {
  const { voiceId } = await ctx.params;
  const url = new URL(req.url);
  const data = await getJson(`/v1/voices/${encodeURIComponent(voiceId)}`, {
    query: { with_settings: url.searchParams.get("with_settings") ?? true },
  });
  return NextResponse.json(data ?? {});
});

/** Edit name/description/labels, or add more samples. */
export const POST = handler(async (req: Request, ctx: Ctx) => {
  const { voiceId } = await ctx.params;
  const incoming = await req.formData();
  const form = new FormData();
  appendField(form, "name", incoming.get("name"));
  appendField(form, "description", incoming.get("description"));
  appendField(form, "labels", incoming.get("labels"));
  appendField(form, "remove_background_noise", incoming.get("remove_background_noise"));
  incoming.getAll("files").forEach((f) => {
    if (f instanceof File) form.append("files", f, f.name || "sample.mp3");
  });
  const data = await getJson(`/v1/voices/${encodeURIComponent(voiceId)}/edit`, { method: "POST", form });
  return NextResponse.json(data ?? { ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const { voiceId } = await ctx.params;
  await getJson(`/v1/voices/${encodeURIComponent(voiceId)}`, { method: "DELETE" });
  return NextResponse.json({ ok: true });
});
