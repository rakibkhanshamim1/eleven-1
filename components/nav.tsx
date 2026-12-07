import type { ReactNode } from "react";
import {
  IconAlign, IconBook, IconBolt, IconChart, IconChat, IconClock, IconCode, IconCog,
  IconFilter, IconGlobe, IconLayers, IconLibrary, IconMegaphone, IconMic, IconMusic,
  IconSparkle, IconSwap, IconText, IconUsers, IconWave,
} from "./icons";

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  blurb: string;
  badge?: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    title: "Generate",
    items: [
      { href: "/text-to-speech", label: "Text to Speech", icon: <IconWave />, blurb: "Turn any text into lifelike speech in 90+ languages." },
      { href: "/text-to-dialogue", label: "Text to Dialogue", icon: <IconUsers />, blurb: "Multi-speaker conversations with expressive audio tags.", badge: "v3" },
      { href: "/voice-changer", label: "Voice Changer", icon: <IconSwap />, blurb: "Keep your delivery, swap the voice. Speech to speech." },
      { href: "/sound-effects", label: "Sound Effects", icon: <IconBolt />, blurb: "Royalty-free sound design from a text prompt." },
      { href: "/music", label: "Music", icon: <IconMusic />, blurb: "Studio-quality tracks with vocals, up to 5 minutes." },
      { href: "/voice-design", label: "Voice Design", icon: <IconSparkle />, blurb: "Describe a voice in words and create it from scratch." },
    ],
  },
  {
    title: "Transcribe & process",
    items: [
      { href: "/speech-to-text", label: "Speech to Text", icon: <IconText />, blurb: "Scribe transcription with diarization and timestamps." },
      { href: "/audio-isolation", label: "Voice Isolator", icon: <IconFilter />, blurb: "Strip background noise and leave a clean voice track." },
      { href: "/forced-alignment", label: "Forced Alignment", icon: <IconAlign />, blurb: "Align a known transcript to audio, word by word." },
      { href: "/dubbing", label: "Dubbing", icon: <IconGlobe />, blurb: "Translate and re-voice video while keeping the speaker." },
    ],
  },
  {
    title: "Voices",
    items: [
      { href: "/voices", label: "My Voices", icon: <IconMic />, blurb: "Clone, edit and tune the voices in your workspace." },
      { href: "/voice-library", label: "Voice Library", icon: <IconLibrary />, blurb: "Browse thousands of community voices and add them." },
    ],
  },
  {
    title: "Agents",
    items: [
      { href: "/agents", label: "Agents", icon: <IconChat />, blurb: "Build, configure and test conversational voice agents." },
      { href: "/conversations", label: "Conversations", icon: <IconClock />, blurb: "Transcripts, audio and analysis of past agent calls." },
    ],
  },
  {
    title: "Workspace",
    items: [
      { href: "/studio", label: "Studio Projects", icon: <IconLayers />, blurb: "Long-form audiobooks and narration projects." },
      { href: "/audio-native", label: "Audio Native", icon: <IconMegaphone />, blurb: "Embeddable article players for your site." },
      { href: "/pronunciation", label: "Pronunciation", icon: <IconBook />, blurb: "Dictionaries that control how words are spoken." },
      { href: "/history", label: "History", icon: <IconClock />, blurb: "Every generation, replayable and downloadable." },
      { href: "/usage", label: "Usage & Billing", icon: <IconChart />, blurb: "Credits, subscription and character breakdowns." },
      { href: "/models", label: "Models", icon: <IconCode />, blurb: "Live model catalogue and capabilities." },
      { href: "/playground", label: "API Playground", icon: <IconCode />, blurb: "Call any endpoint and inspect the raw response." },
      { href: "/settings", label: "Settings", icon: <IconCog />, blurb: "API key status, keys, webhooks and workspace." },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV.flatMap((s) => s.items);
