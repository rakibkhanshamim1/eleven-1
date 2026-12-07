/**
 * Central place where every environment variable is read.
 * Server-only values must never be imported from a client component.
 */

function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

function bool(name: string, fallback = false): boolean {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v === "1" || v.toLowerCase() === "true" || v.toLowerCase() === "yes";
}

function num(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

/** Server-only configuration. Do not import into `"use client"` files. */
export const serverConfig = {
  apiKey: str("ELEVENLABS_API_KEY"),
  baseUrl: str("ELEVENLABS_API_BASE_URL", "https://api.elevenlabs.io").replace(/\/+$/, ""),
  wsBaseUrl: str("ELEVENLABS_WS_BASE_URL", "wss://api.elevenlabs.io").replace(/\/+$/, ""),
  timeoutMs: num("ELEVENLABS_TIMEOUT_MS", 600_000),
  readOnly: bool("NEXPLAIN_READ_ONLY", false),
  disableLogging: bool("ELEVENLABS_DISABLE_LOGGING", false),
  webhookSecret: str("ELEVENLABS_WEBHOOK_SECRET"),
  webhookToleranceSeconds: num("ELEVENLABS_WEBHOOK_TOLERANCE_SECONDS", 1800),
  agentId: str("ELEVENLABS_AGENT_ID"),
  defaults: {
    voiceId: str("ELEVENLABS_DEFAULT_VOICE_ID", "21m00Tcm4TlvDq8ikWAM"),
    ttsModel: str("ELEVENLABS_DEFAULT_TTS_MODEL", "eleven_multilingual_v2"),
    sttModel: str("ELEVENLABS_DEFAULT_STT_MODEL", "scribe_v2"),
    musicModel: str("ELEVENLABS_DEFAULT_MUSIC_MODEL", "music_v2_5"),
    sfxModel: str("ELEVENLABS_DEFAULT_SFX_MODEL", "eleven_text_to_sound_v3"),
    stsModel: str("ELEVENLABS_DEFAULT_STS_MODEL", "eleven_multilingual_sts_v2"),
    ttvModel: str("ELEVENLABS_DEFAULT_TTV_MODEL", "eleven_ttv_v3"),
    outputFormat: str("ELEVENLABS_DEFAULT_OUTPUT_FORMAT", "mp3_44100_128"),
  },
};

export function hasApiKey(): boolean {
  return serverConfig.apiKey.trim().length > 0;
}

export { publicConfig } from "./public-config";
