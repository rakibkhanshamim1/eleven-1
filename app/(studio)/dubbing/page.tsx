import type { Metadata } from "next";
import DubbingStudio from "./client";

export const metadata: Metadata = { title: "Dubbing" };

export default function Page() {
  return <DubbingStudio />;
}
