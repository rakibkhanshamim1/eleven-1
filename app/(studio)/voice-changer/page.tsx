import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import VoiceChangerStudio from "./client";

export const metadata: Metadata = { title: "Voice Changer" };

export default function Page() {
  return (
    <VoiceChangerStudio
      defaultVoiceId={serverConfig.defaults.voiceId}
      defaultModelId={serverConfig.defaults.stsModel}
      defaultOutputFormat={serverConfig.defaults.outputFormat}
    />
  );
}
