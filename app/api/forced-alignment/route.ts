import { NextResponse } from "next/server";
import { ElevenError, getJson } from "@/lib/eleven";
import { appendField, handler } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Aligns a known transcript to audio and returns per-word timings. */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const file = incoming.get("file");
  const text = incoming.get("text");
  if (!(file instanceof Blob)) throw new ElevenError("An audio `file` is required", 400);
  if (!text) throw new ElevenError("The `text` transcript is required", 400);

  const form = new FormData();
  form.append("file", file, (file as File).name || "audio.mp3");
  form.append("text", String(text));
  appendField(form, "enabled_spooled_file", incoming.get("enabled_spooled_file"));

  const data = await getJson("/v1/forced-alignment", { method: "POST", form });
  return NextResponse.json(data ?? {});
});
