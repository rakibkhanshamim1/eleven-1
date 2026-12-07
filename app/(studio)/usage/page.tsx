import type { Metadata } from "next";
import UsageStudio from "./client";

export const metadata: Metadata = { title: "Usage & Billing" };

export default function Page() {
  return <UsageStudio />;
}
