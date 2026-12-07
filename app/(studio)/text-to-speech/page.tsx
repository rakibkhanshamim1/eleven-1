import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import TextToSpeechStudio from "./client";

export const metadata: Metadata = {
  title: "Text to Speech",
  description: "Generate lifelike speech from text in 90+ languages.",
};

export default function Page() {
  return (
    <TextToSpeechStudio
      defaultVoiceId={serverConfig.defaults.voiceId}
      defaultModelId={serverConfig.defaults.ttsModel}
      defaultOutputFormat={serverConfig.defaults.outputFormat}
    />
  );
}
