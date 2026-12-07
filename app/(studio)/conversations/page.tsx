import type { Metadata } from "next";
import ConversationsStudio from "./client";

export const metadata: Metadata = { title: "Conversations" };

export default function Page() {
  return <ConversationsStudio />;
}
