import type { Metadata } from "next";
import { serverConfig } from "@/lib/config";
import AgentsStudio from "./client";

export const metadata: Metadata = { title: "Agents" };

export default function Page() {
  return <AgentsStudio defaultAgentId={serverConfig.agentId} />;
}
