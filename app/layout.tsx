import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const appName = process.env.NEXT_PUBLIC_APP_NAME || "NExplain";
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${appName} — AI voice, speech and audio platform`,
    template: `%s · ${appName}`,
  },
  description:
    "Text to Speech, Voice Changer, Speech to Text, Dubbing, Music, Sound Effects, Voice Design and Conversational Agents — one API, 90+ languages.",
  openGraph: {
    title: `${appName} — AI voice, speech and audio platform`,
    description:
      "Generate lifelike speech, clone voices, transcribe audio, dub video and build voice agents.",
    url: appUrl,
    siteName: appName,
    type: "website",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
