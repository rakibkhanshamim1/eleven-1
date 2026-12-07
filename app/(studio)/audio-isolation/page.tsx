import type { Metadata } from "next";
import AudioIsolationStudio from "./client";

export const metadata: Metadata = { title: "Voice Isolator" };

export default function Page() {
  return <AudioIsolationStudio />;
}
