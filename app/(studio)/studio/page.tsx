import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import StudioProjects from "./client";

export const metadata: Metadata = { title: "Studio Projects" };

export default function Page() {
  return (
    <StudioProjects defaultVoiceId={serverConfig.defaults.voiceId} defaultModelId={serverConfig.defaults.ttsModel} />
  );
}
