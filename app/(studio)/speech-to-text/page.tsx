import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import SpeechToTextStudio from "./client";

export const metadata: Metadata = { title: "Speech to Text" };

export default function Page() {
  return <SpeechToTextStudio defaultModelId={serverConfig.defaults.sttModel} />;
}
