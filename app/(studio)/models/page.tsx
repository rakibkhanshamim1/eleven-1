import type { Metadata } from "next";
import ModelsStudio from "./client";

export const metadata: Metadata = { title: "Models" };

export default function Page() {
  return <ModelsStudio />;
}
