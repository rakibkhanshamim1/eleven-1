/**
 * Static catalogues: models, output formats, languages and navigation.
 * The live model list is also fetched from /api/models — this acts as the
 * fallback and as the source of UI copy.
 */

export interface ModelInfo {
  id: string;
  name: string;
  blurb: string;
  charLimit?: number;
  latency?: string;
  languages?: string;
  badge?: "new" | "deprecated" | "fastest" | "quality";
  family: "tts" | "sts" | "stt" | "ttv" | "sfx" | "music" | "realtime";
}

export const MODELS: ModelInfo[] = [
  // ---- Text to Speech -------------------------------------------------------
  { id: "eleven_v4", name: "Eleven v4", blurb: "Most emotive model. Audio tags, 90+ languages.", charLimit: 100000, languages: "90+", badge: "new", family: "tts" },
  { id: "eleven_v4_turbo", name: "Eleven v4 Turbo", blurb: "v4 quality at ~100ms latency.", charLimit: 40000, latency: "~100ms", languages: "90+", badge: "new", family: "tts" },
  { id: "eleven_v3", name: "Eleven v3", blurb: "Expressive, supports multi-speaker dialogue and audio tags.", charLimit: 5000, languages: "70+", badge: "quality", family: "tts" },
  { id: "eleven_v3_conversational", name: "Eleven v3 Conversational", blurb: "Low-latency v3 tuned for live conversation.", charLimit: 5000, latency: "~165ms", languages: "70+", family: "tts" },
  { id: "eleven_multilingual_v2", name: "Eleven Multilingual v2", blurb: "Stable, high-quality workhorse model.", charLimit: 10000, languages: "29", family: "tts" },
  { id: "eleven_flash_v2_5", name: "Eleven Flash v2.5", blurb: "Ultra-low latency for realtime use.", charLimit: 40000, latency: "~75ms", languages: "32", badge: "fastest", family: "tts" },
  { id: "eleven_flash_v2", name: "Eleven Flash v2", blurb: "English-only low-latency model.", charLimit: 30000, latency: "~135ms", languages: "en", family: "tts" },
  { id: "eleven_turbo_v2_5", name: "Eleven Turbo v2.5", blurb: "Deprecated — use Flash v2.5.", charLimit: 40000, badge: "deprecated", family: "tts" },
  { id: "eleven_turbo_v2", name: "Eleven Turbo v2", blurb: "Deprecated — use Flash v2.", charLimit: 30000, badge: "deprecated", family: "tts" },

  // ---- Voice Changer (speech to speech) ------------------------------------
  { id: "eleven_multilingual_sts_v2", name: "Multilingual STS v2", blurb: "Voice changer across 29 languages.", family: "sts" },
  { id: "eleven_english_sts_v2", name: "English STS v2", blurb: "English-only voice changer.", family: "sts" },

  // ---- Speech to Text -------------------------------------------------------
  { id: "scribe_v3", name: "Scribe v3", blurb: "27% fewer errors than v2. 90+ languages.", badge: "new", family: "stt" },
  { id: "scribe_v3_live", name: "Scribe v3 Live", blurb: "Realtime streaming transcription.", badge: "new", family: "stt" },
  { id: "scribe_v2", name: "Scribe v2", blurb: "Over 98% accuracy with keyterm prompting.", family: "stt" },
  { id: "scribe_v2_realtime", name: "Scribe v2 Realtime", blurb: "~150ms latency streaming model.", family: "stt" },
  { id: "scribe_v2_medical", name: "Scribe v2 Medical", blurb: "HIPAA-eligible, zero retention mode.", family: "stt" },
  { id: "scribe_v1", name: "Scribe v1", blurb: "Deprecated — use Scribe v2.", badge: "deprecated", family: "stt" },

  // ---- Voice design ---------------------------------------------------------
  { id: "eleven_ttv_v3", name: "Eleven TTV v3", blurb: "Design a brand-new voice from a text prompt.", badge: "new", family: "ttv" },
  { id: "eleven_multilingual_ttv_v2", name: "Multilingual TTV v2", blurb: "Previous generation voice designer.", family: "ttv" },

  // ---- Sound effects --------------------------------------------------------
  { id: "eleven_text_to_sound_v3", name: "Text to Sound v3", blurb: "Royalty-free sound effects from a prompt.", badge: "new", family: "sfx" },
  { id: "eleven_text_to_sound_v2", name: "Text to Sound v2", blurb: "Deprecated — removal March 1, 2027.", badge: "deprecated", family: "sfx" },

  // ---- Music ----------------------------------------------------------------
  { id: "music_v2_5", name: "Eleven Music v2.5", blurb: "Studio-quality music with vocals, up to 5 minutes.", badge: "new", family: "music" },
  { id: "music_v2", name: "Eleven Music v2", blurb: "Previous generation music model.", family: "music" },

  // ---- Realtime agents ------------------------------------------------------
  { id: "eleven_realtime_v1_mini", name: "Realtime v1 Mini", blurb: "620ms time to first audio. OpenAI Realtime compatible.", badge: "new", family: "realtime" },
  { id: "eleven_realtime_v1_max", name: "Realtime v1 Max", blurb: "570ms, tool calling, highest quality.", badge: "new", family: "realtime" },
];

export function modelsFor(family: ModelInfo["family"]): ModelInfo[] {
  return MODELS.filter((m) => m.family === family && m.badge !== "deprecated");
}

export function modelById(id: string): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}

/** `codec_samplerate_bitrate` strings accepted by the `output_format` query param. */
export const OUTPUT_FORMATS: { id: string; label: string; group: string }[] = [
  { id: "mp3_22050_32", label: "MP3 · 22.05 kHz · 32 kbps", group: "MP3" },
  { id: "mp3_44100_32", label: "MP3 · 44.1 kHz · 32 kbps", group: "MP3" },
  { id: "mp3_44100_64", label: "MP3 · 44.1 kHz · 64 kbps", group: "MP3" },
  { id: "mp3_44100_96", label: "MP3 · 44.1 kHz · 96 kbps", group: "MP3" },
  { id: "mp3_44100_128", label: "MP3 · 44.1 kHz · 128 kbps (default)", group: "MP3" },
  { id: "mp3_44100_192", label: "MP3 · 44.1 kHz · 192 kbps", group: "MP3" },
  { id: "pcm_8000", label: "PCM · 8 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "pcm_16000", label: "PCM · 16 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "pcm_22050", label: "PCM · 22.05 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "pcm_24000", label: "PCM · 24 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "pcm_44100", label: "PCM · 44.1 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "pcm_48000", label: "PCM · 48 kHz", group: "PCM (raw 16-bit LE)" },
  { id: "ulaw_8000", label: "μ-law · 8 kHz (Twilio)", group: "Telephony" },
  { id: "alaw_8000", label: "A-law · 8 kHz", group: "Telephony" },
  { id: "opus_48000_32", label: "Opus · 48 kHz · 32 kbps", group: "Opus" },
  { id: "opus_48000_64", label: "Opus · 48 kHz · 64 kbps", group: "Opus" },
  { id: "opus_48000_96", label: "Opus · 48 kHz · 96 kbps", group: "Opus" },
  { id: "opus_48000_128", label: "Opus · 48 kHz · 128 kbps", group: "Opus" },
  { id: "opus_48000_192", label: "Opus · 48 kHz · 192 kbps", group: "Opus" },
];

export function extensionFor(outputFormat: string): string {
  if (outputFormat.startsWith("mp3")) return "mp3";
  if (outputFormat.startsWith("opus")) return "ogg";
  if (outputFormat.startsWith("pcm")) return "pcm";
  if (outputFormat.startsWith("ulaw") || outputFormat.startsWith("alaw")) return "wav";
  return "bin";
}

/** Languages supported across the multilingual models. */
export const LANGUAGES: { code: string; name: string }[] = [
  { code: "en", name: "English" }, { code: "ja", name: "Japanese" }, { code: "zh", name: "Chinese" },
  { code: "de", name: "German" }, { code: "hi", name: "Hindi" }, { code: "fr", name: "French" },
  { code: "ko", name: "Korean" }, { code: "pt", name: "Portuguese" }, { code: "it", name: "Italian" },
  { code: "es", name: "Spanish" }, { code: "id", name: "Indonesian" }, { code: "nl", name: "Dutch" },
  { code: "tr", name: "Turkish" }, { code: "fil", name: "Filipino" }, { code: "pl", name: "Polish" },
  { code: "sv", name: "Swedish" }, { code: "bg", name: "Bulgarian" }, { code: "ro", name: "Romanian" },
  { code: "ar", name: "Arabic" }, { code: "cs", name: "Czech" }, { code: "el", name: "Greek" },
  { code: "fi", name: "Finnish" }, { code: "hr", name: "Croatian" }, { code: "ms", name: "Malay" },
  { code: "sk", name: "Slovak" }, { code: "da", name: "Danish" }, { code: "ta", name: "Tamil" },
  { code: "uk", name: "Ukrainian" }, { code: "ru", name: "Russian" }, { code: "hu", name: "Hungarian" },
  { code: "no", name: "Norwegian" }, { code: "vi", name: "Vietnamese" }, { code: "bn", name: "Bengali" },
  { code: "ur", name: "Urdu" }, { code: "he", name: "Hebrew" }, { code: "th", name: "Thai" },
];

/** Target languages supported by Dubbing. */
export const DUBBING_LANGUAGES = LANGUAGES;

/** v3 audio tags that can be inlined in the prompt. */
export const AUDIO_TAGS = [
  "[excited]", "[whispers]", "[laughs]", "[laughs harder]", "[sighs]", "[sarcastic]",
  "[curious]", "[crying]", "[mischievously]", "[starts laughing]", "[wheezing]",
  "[snorts]", "[exhales]", "[short pause]", "[long pause]", "[sings]", "[shouting]",
  "[strong French accent]", "[happy]", "[sad]", "[angry]", "[nervous]", "[clears throat]",
];

/** Voice setting presets that mirror the ElevenLabs studio sliders. */
export const VOICE_PRESETS = {
  creative: { stability: 0.3, similarity_boost: 0.75, style: 0.45, speed: 1 },
  natural: { stability: 0.5, similarity_boost: 0.75, style: 0, speed: 1 },
  robust: { stability: 0.85, similarity_boost: 0.85, style: 0, speed: 1 },
} as const;
