import { ElevenError } from "@/lib/eleven";
import { appendField, handler, proxyBinary } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Removes background noise and music, leaving the voice. */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const audio = incoming.get("audio");
  if (!(audio instanceof Blob)) throw new ElevenError("An `audio` file is required", 400);

  const form = new FormData();
  form.append("audio", audio, (audio as File).name || "input.mp3");
  appendField(form, "file_format", incoming.get("file_format"));

  return proxyBinary("/v1/audio-isolation", {
    method: "POST",
    form,
    filename: "nexplain-isolated.mp3",
  });
});
