import type { Metadata } from "next";
import { publicConfig } from "@/lib/public-config";
import SettingsStudio from "./client";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <SettingsStudio appUrl={publicConfig.appUrl} />;
}
