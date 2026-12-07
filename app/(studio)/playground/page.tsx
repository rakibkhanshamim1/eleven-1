import type { Metadata } from "next";
import PlaygroundStudio from "./client";

export const metadata: Metadata = { title: "API Playground" };

export default function Page() {
  return <PlaygroundStudio />;
}
