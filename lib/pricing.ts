/**
 * Price table mirrored from https://elevenlabs.io/pricing/api
 * (read 2026-12-03). Used by the /pricing page and the in-app cost estimator.
 * All prices are USD and exclude taxes.
 */

export const TIERS = [
  { id: "free", name: "Free", price: 0, note: "No commitment", cta: "Start for free" },
  { id: "starter", name: "Starter", price: 6, promo: "First month $1", cta: "Choose Starter" },
  { id: "creator", name: "Creator", price: 22, promo: "First month 50% off", popular: true, cta: "Choose Creator" },
  { id: "pro", name: "Pro", price: 99, cta: "Choose Pro" },
  { id: "scale", name: "Scale", price: 299, cta: "Choose Scale" },
  { id: "business", name: "Business", price: 990, cta: "Choose Business" },
] as const;

export type TierId = (typeof TIERS)[number]["id"];

export interface PriceRow {
  id: string;
  product: string;
  model: string;
  unit: string;
  /** Price per unit in USD. */
  price: number;
  badge?: "new" | "deprecated";
  notes: string;
  /** Included allowance per tier, in the row's unit. Order matches TIERS. */
  included?: (number | null)[];
  includedUnit?: string;
}

export const PRICE_ROWS: PriceRow[] = [
  // ---- Text to Speech (per 1K characters) ----------------------------------
  { id: "tts-v4", product: "Text to Speech", model: "Eleven v4", unit: "1K characters", price: 0.08, badge: "new", notes: "Most emotive model. Audio tags, 90+ languages. 10,000 char request limit.", included: [10000, 75000, 275000, 1238000, 3738000, 12375000], includedUnit: "characters" },
  { id: "tts-v4-turbo", product: "Text to Speech", model: "Eleven v4 Turbo", unit: "1K characters", price: 0.04, badge: "new", notes: "~100ms latency, 90+ languages.", included: [20000, 150000, 550000, 2475000, 7475000, 24750000], includedUnit: "characters" },
  { id: "tts-v3", product: "Text to Speech", model: "Eleven v3", unit: "1K characters", price: 0.08, notes: "5,000 character limit. Multi-speaker dialogue. 70+ languages.", included: [10000, 75000, 275000, 1238000, 3738000, 12375000], includedUnit: "characters" },
  { id: "tts-v3-conv", product: "Text to Speech", model: "Eleven v3 Conversational", unit: "1K characters", price: 0.04, notes: "~280ms latency, 70+ languages, custom audio tags.", included: [20000, 150000, 550000, 2475000, 7475000, 24750000], includedUnit: "characters" },
  { id: "tts-v2-multi", product: "Text to Speech", model: "Eleven Multilingual v2", unit: "1K characters", price: 0.08, notes: "10,000 character limit. 29 languages.", included: [10000, 75000, 275000, 1238000, 3738000, 12375000], includedUnit: "characters" },
  { id: "tts-flash", product: "Text to Speech", model: "Flash / Turbo v2.5", unit: "1K characters", price: 0.04, notes: "~75ms latency, 32 languages, 40,000 character limit.", included: [20000, 150000, 550000, 2475000, 7475000, 24750000], includedUnit: "characters" },

  // ---- Speech to Text (per hour) ------------------------------------------
  { id: "stt-v3", product: "Speech to Text", model: "Scribe v3", unit: "hour", price: 0.20, badge: "new", notes: "27% fewer errors than Scribe v2. 90+ languages.", included: [5, 30, 110, 495, 1495, 4950], includedUnit: "hours" },
  { id: "stt-v3-live", product: "Speech to Text", model: "Scribe v3 Live", unit: "hour", price: 0.22, badge: "new", notes: "Realtime. 43% fewer errors than v2 Realtime.", included: [4.5, 27, 100, 450, 1359, 4500], includedUnit: "hours" },
  { id: "stt-v2", product: "Speech to Text", model: "Scribe v2", unit: "hour", price: 0.20, notes: "Over 98% accuracy, keyterm prompting.", included: [5, 30, 110, 495, 1495, 4950], includedUnit: "hours" },
  { id: "stt-v2-medical", product: "Speech to Text", model: "Scribe v2 Medical", unit: "hour", price: 0.20, notes: "HIPAA-eligible, BAAs, Zero Retention Mode.", included: [5, 30, 110, 495, 1495, 4950], includedUnit: "hours" },
  { id: "stt-v2-realtime", product: "Speech to Text", model: "Scribe v2 Realtime", unit: "hour", price: 0.22, notes: "~150ms latency, 90+ languages.", included: [4.5, 27, 100, 450, 1359, 4500], includedUnit: "hours" },

  // ---- Realtime / agents (per minute) -------------------------------------
  { id: "rt-mini", product: "Realtime (Speech to Speech)", model: "Realtime v1 Mini", unit: "minute", price: 0.08, badge: "new", notes: "620ms time to first audio. OpenAI Realtime-compatible. Plus LLM usage: $0.20/1M in, $6.00/1M out.", included: [14, 71, 262, 1179, 3562, 11794], includedUnit: "minutes" },
  { id: "rt-max", product: "Realtime (Speech to Speech)", model: "Realtime v1 Max", unit: "minute", price: 0.08, badge: "new", notes: "570ms, tool calling. Plus LLM usage: $1.80/1M in, $9.00/1M out.", included: [12, 59, 216, 971, 2934, 9714], includedUnit: "minutes" },
  { id: "rt-burst", product: "Realtime (Speech to Speech)", model: "Burst pricing", unit: "minute", price: 0.16, notes: "Applies to connected audio above your concurrency limit.", included: [4, 6, 10, 20, 30, 40], includedUnit: "concurrent calls" },
  { id: "speech-engine", product: "Speech Engine", model: "Agents voice", unit: "minute", price: 0.08, notes: "Add voice to a chat agent. 90+ languages. Burst $0.160/min.", included: [15, 75, 275, 1238, 3738, 12375], includedUnit: "minutes" },

  // ---- Audio products (per minute) ----------------------------------------
  { id: "music", product: "Music", model: "Eleven Music", unit: "minute", price: 0.15, notes: "5-minute limit. Commercial licensing on Starter+. 44.1kHz, 128-192kbps. Finetune $1.50 each.", included: [3, 40, 147, 660, 1993, 6600], includedUnit: "minutes" },
  { id: "isolator", product: "Voice Isolator", model: "Audio isolation", unit: "minute", price: 0.12, notes: "Files up to 500MB / 1 hour.", included: [8.3, 50, 183, 825, 2492, 8250], includedUnit: "minutes" },
  { id: "voice-changer", product: "Voice Changer", model: "Speech to Speech", unit: "minute", price: 0.12, notes: "17,000+ voices, 70+ languages.", included: [8.3, 50, 183, 825, 2492, 8250], includedUnit: "minutes" },
  { id: "sfx", product: "Sound Effects", model: "Text to Sound", unit: "minute", price: 0.12, notes: "Royalty-free. MP3 (44.1kHz) or WAV (48kHz).", included: [8, 150, 605, 3000, 9000, 30000], includedUnit: "generations" },

  // ---- Dubbing (per source minute per target language) --------------------
  { id: "dub-v1-wm", product: "Dubbing v1", model: "With watermark", unit: "minute", price: 0.33, notes: "29 languages, automatic speaker detection.", included: [2.53, 18, 67, 300, 906, 3000], includedUnit: "minutes" },
  { id: "dub-v1", product: "Dubbing v1", model: "Without watermark", unit: "minute", price: 0.50, notes: "29 languages, automatic speaker detection.", included: [null, 12, 44, 198, 598, 1980], includedUnit: "minutes" },
  { id: "dub-v2", product: "Dubbing v2", model: "End-to-end", unit: "minute", price: 2.20, badge: "new", notes: "92 languages. Preserves voice and emotion.", included: [null, 3, 10, 45, 136, 450], includedUnit: "minutes" },
];

export const STT_ADDONS = [
  { name: "Keyterm prompting (batch)", unit: "hour", price: 0.05 },
  { name: "Keyterm prompting (realtime)", unit: "hour", price: 0.05 },
  { name: "Keyterm library (Scribe v3 Live)", unit: "hour", price: 0.05 },
  { name: "Transcript editing (batch & realtime)", unit: "hour", price: 0.066 },
];

export const EXTRAS = {
  startupGrant: {
    title: "Startup Grants Program",
    bullets: ["12 months free", "33,000,000 characters", "High concurrency limits and improved support"],
  },
  enterprise: {
    title: "Enterprise Plan",
    bullets: [
      "Custom terms & assurance around DPA/SLAs",
      "Custom SSO & Priority support",
      "BAAs for HIPAA customers, and more",
    ],
  },
  payg: {
    title: "Pay as you go",
    bullets: [
      "No commitment, cancel anytime",
      "Access to all NExplain products and models",
      "Pay only for what you use",
      "Scales with your usage",
    ],
  },
};

export const FAQ = [
  {
    q: "What is included in the free tier?",
    a: "10,000 characters on Eleven v4, v3 and Multilingual v2; 20,000 characters on Turbo-class models; 4.5 hours of Scribe batch transcription and 2.5 hours of realtime. Voice Library voices cannot be used through the API on the free tier.",
  },
  {
    q: "How are credits deducted?",
    a: "Self-serve plans deduct credits at a plan-specific rate. Pay-as-you-go credits convert at the plan's rate and expire 12 months after purchase.",
  },
  {
    q: "What are the maximum request sizes?",
    a: "10,000 characters for Eleven v4 and Multilingual v2, 5,000 for Eleven v3, and 40,000 for Flash and Turbo v2.5. Speech to Text accepts files up to 5 GB.",
  },
  {
    q: "How is dubbing billed?",
    a: "Per source minute per target language. A 10-minute video dubbed into 3 languages is billed as 30 minutes.",
  },
  {
    q: "What happens when I change plans?",
    a: "Upgrades take effect immediately and unused credits roll into the new quota. Downgrades and cancellations keep the paid plan until the cycle ends, then the account moves to Free and unused paid credits expire.",
  },
  {
    q: "How is Speech to Text billed?",
    a: "Per second of audio, with no minimum charge.",
  },
];

/** Cost of n characters on a given TTS price row, in USD. */
export function costForCharacters(rowId: string, characters: number): number | null {
  const row = PRICE_ROWS.find((r) => r.id === rowId);
  if (!row || row.unit !== "1K characters") return null;
  return (characters / 1000) * row.price;
}

/** Cost of n seconds of audio for a per-minute or per-hour row, in USD. */
export function costForSeconds(rowId: string, seconds: number): number | null {
  const row = PRICE_ROWS.find((r) => r.id === rowId);
  if (!row) return null;
  if (row.unit === "minute") return (seconds / 60) * row.price;
  if (row.unit === "hour") return (seconds / 3600) * row.price;
  return null;
}

export function formatUsd(value: number): string {
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(4)}`;
  if (value < 1) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(2)}`;
}

export function formatCount(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1000) return value.toLocaleString("en-US");
  return String(value);
}
