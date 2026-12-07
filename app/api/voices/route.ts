import { NextResponse } from "next/server";
import { ElevenError, getJson, getJsonFirst } from "@/lib/eleven";
import { appendField, handler, pickParams } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** List workspace voices. Uses /v2/voices for search + pagination. */
export const GET = handler(async (req: Request) => {
  const params = pickParams(req, [
    "search", "page_size", "next_page_token", "category", "voice_type", "sort", "sort_direction",
    "include_total_count",
  ]);
  if (!params.page_size) params.page_size = 100;
  const data = await getJsonFirst<Record<string, unknown>>(["/v2/voices", "/v1/voices"], { query: params });
  return NextResponse.json(data ?? { voices: [] });
});

/**
 * Instant Voice Cloning: upload 1+ samples and get a voice back.
 * Expects multipart/form-data with `files` (repeatable), `name`, `description`, `labels`.
 */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const files = incoming.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) throw new ElevenError("At least one audio sample is required", 400);
  const name = String(incoming.get("name") || "").trim();
  if (!name) throw new ElevenError("A voice `name` is required", 400);

  const form = new FormData();
  form.append("name", name);
  files.forEach((file) => form.append("files", file, file.name || "sample.mp3"));
  appendField(form, "description", incoming.get("description"));
  appendField(form, "labels", incoming.get("labels"));
  appendField(form, "remove_background_noise", incoming.get("remove_background_noise"));

  const data = await getJson("/v1/voices/add", { method: "POST", form });
  return NextResponse.json(data ?? {});
});
