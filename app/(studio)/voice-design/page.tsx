import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import VoiceDesignStudio from "./client";

export const metadata: Metadata = { title: "Voice Design" };

export default function Page() {
  return <VoiceDesignStudio defaultModelId={serverConfig.defaults.ttvModel} />;
}
