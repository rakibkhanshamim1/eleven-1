import { NextResponse } from "next/server";
import { getJsonFirst } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

export const GET = handler(async () => {
  const data = await getJsonFirst<Record<string, unknown>>(["/v1/studio/projects", "/v1/projects"]);
  return NextResponse.json(data ?? { projects: [] });
});

/**
 * Creates a long-form Studio project from pasted text, a document upload or a URL.
 * Expects multipart/form-data.
 */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const form = new FormData();
  for (const key of [
    "name", "default_title_voice_id", "default_paragraph_voice_id", "default_model_id",
    "from_url", "from_content_json", "quality_preset", "title", "author", "description",
    "genres", "target_audience", "language", "content_type", "original_publication_date",
    "mature_content", "isbn_number", "acx_volume_normalization", "volume_normalization",
    "pronunciation_dictionary_locators", "callback_url", "fiction", "apply_text_normalization",
    "auto_convert", "text",
  ]) {
    appendField(form, key, incoming.get(key));
  }
  const doc = incoming.get("from_document");
  if (doc instanceof Blob) form.append("from_document", doc, (doc as File).name || "document.txt");

  const data = await getJsonFirst(["/v1/studio/projects", "/v1/projects/add"], { method: "POST", form });
  return NextResponse.json(data ?? {});
});
