import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import MusicStudio from "./client";

export const metadata: Metadata = { title: "Music" };

export default function Page() {
  return <MusicStudio defaultModelId={serverConfig.defaults.musicModel} />;
}
