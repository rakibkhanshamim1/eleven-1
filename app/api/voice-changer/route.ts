import { serverConfig } from "@/lib/config";
import { loggingQuery } from "@/lib/eleven";
import { ElevenError } from "@/lib/eleven";
import { appendField, handler, proxyBinary } from "@/lib/route-helpers";
import { extensionFor } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Speech to speech: your performance, a different voice. */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const audio = incoming.get("audio");
  if (!(audio instanceof Blob)) throw new ElevenError("An `audio` file is required", 400);

  const voiceId = String(incoming.get("voice_id") || serverConfig.defaults.voiceId);
  const outputFormat = String(incoming.get("output_format") || serverConfig.defaults.outputFormat);

  const form = new FormData();
  form.append("audio", audio, (audio as File).name || "input.mp3");
  appendField(form, "model_id", incoming.get("model_id") || serverConfig.defaults.stsModel);
  appendField(form, "voice_settings", incoming.get("voice_settings"));
  appendField(form, "seed", incoming.get("seed"));
  appendField(form, "remove_background_noise", incoming.get("remove_background_noise"));
  appendField(form, "file_format", incoming.get("file_format"));

  return proxyBinary(`/v1/speech-to-speech/${encodeURIComponent(voiceId)}`, {
    method: "POST",
    form,
    query: { output_format: outputFormat, ...loggingQuery() },
    filename: `nexplain-voice-changer.${extensionFor(outputFormat)}`,
  });
});
