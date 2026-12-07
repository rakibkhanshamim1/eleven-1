import type { Metadata } from "next";
import PronunciationStudio from "./client";

export const metadata: Metadata = { title: "Pronunciation" };

export default function Page() {
  return <PronunciationStudio />;
}
