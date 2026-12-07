import type { Metadata } from "next";
import VoicesStudio from "./client";

export const metadata: Metadata = { title: "My Voices" };

export default function Page() {
  return <VoicesStudio />;
}
