import type { Metadata } from "next";
import HistoryStudio from "./client";

export const metadata: Metadata = { title: "History" };

export default function Page() {
  return <HistoryStudio />;
}
