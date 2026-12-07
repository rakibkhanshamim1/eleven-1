import type { Metadata } from "next";
import ForcedAlignmentStudio from "./client";

export const metadata: Metadata = { title: "Forced Alignment" };

export default function Page() {
  return <ForcedAlignmentStudio />;
}
