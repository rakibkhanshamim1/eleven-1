import type { Metadata } from "next";
import VoiceLibraryStudio from "./client";

export const metadata: Metadata = { title: "Voice Library" };

export default function Page() {
  return <VoiceLibraryStudio />;
}
