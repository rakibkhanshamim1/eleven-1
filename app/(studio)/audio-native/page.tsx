import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import AudioNativeStudio from "./client";

export const metadata: Metadata = { title: "Audio Native" };

export default function Page() {
  return (
    <AudioNativeStudio defaultVoiceId={serverConfig.defaults.voiceId} defaultModelId={serverConfig.defaults.ttsModel} />
  );
}
