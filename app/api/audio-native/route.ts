import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Creates an embeddable Audio Native player for an article. */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const form = new FormData();
  for (const key of [
    "name", "image", "author", "title", "small", "text_color", "background_color",
    "sessionization", "voice_id", "model_id", "auto_convert", "apply_text_normalization",
  ]) {
    appendField(form, key, incoming.get(key));
  }
  const file = incoming.get("file");
  if (file instanceof Blob) form.append("file", file, (file as File).name || "article.html");

  const data = await getJson("/v1/audio-native", { method: "POST", form });
  return NextResponse.json(data ?? {});
});
