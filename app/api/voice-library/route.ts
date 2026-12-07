import { NextResponse } from "next/server";
import { ElevenError, getJson } from "@/lib/eleven";
import { handler, pickParams, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Browse the public (shared) voice library. */
export const GET = handler(async (req: Request) => {
  const params = pickParams(req, [
    "page_size", "page", "search", "category", "gender", "age", "accent", "language", "locale",
    "use_cases", "descriptives", "featured", "sort", "min_notice_period_days", "include_custom_rates",
    "reader_app_enabled",
  ]);
  if (!params.page_size) params.page_size = 30;
  const data = await getJson("/v1/shared-voices", { query: params });
  return NextResponse.json(data ?? { voices: [] });
});

/** Add a library voice to the workspace. */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{ public_owner_id: string; voice_id: string; new_name: string }>(req);
  if (!body.public_owner_id || !body.voice_id) {
    throw new ElevenError("`public_owner_id` and `voice_id` are required", 400);
  }
  const path = `/v1/voices/add/${encodeURIComponent(body.public_owner_id)}/${encodeURIComponent(body.voice_id)}`;
  const data = await getJson(path, { method: "POST", json: { new_name: body.new_name } });
  return NextResponse.json(data ?? { ok: true });
});
