import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import DialogueStudio from "./client";

export const metadata: Metadata = { title: "Text to Dialogue" };

export default function Page() {
  return (
    <DialogueStudio
      defaultVoiceId={serverConfig.defaults.voiceId}
      defaultOutputFormat={serverConfig.defaults.outputFormat}
    />
  );
}
