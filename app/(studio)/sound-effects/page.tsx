import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import SoundEffectsStudio from "./client";

export const metadata: Metadata = { title: "Sound Effects" };

export default function Page() {
  return (
    <SoundEffectsStudio
      defaultModelId={serverConfig.defaults.sfxModel}
      defaultOutputFormat={serverConfig.defaults.outputFormat}
    />
  );
}
