# NExplain

A full-featured, self-hosted AI audio platform built on **Next.js 16** + **React 19** + **Tailwind CSS v4**.
It wraps the entire ElevenLabs API surface — speech, voices, transcription, dubbing, music, sound design and
realtime voice agents — behind one studio UI and one set of server-side route handlers.

Everything is wired and working. The only thing it needs from you is an API key.

> **First time setting this up?** Follow [SETUP.md](SETUP.md) — it walks through creating the key,
> wiring it in, verifying it, and the optional extras (agents, webhooks, residency), with a
> troubleshooting table at the end.

---

## 1. Quick start

```bash
npm install          # already done if you are reading this in the repo
cp .env.example .env.local      # .env.local already exists with the same contents
# open .env.local and paste your key after ELEVENLABS_API_KEY=
npm run dev
```

Open <http://localhost:3000>.

Without a key the app still builds, runs and navigates. Every page renders, and any request that needs the
API returns a clear `503` explaining what is missing. Add the key, restart, and every page goes live —
no code changes, no rebuild.

```bash
npm run dev     # development server (Turbopack)
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint
```

---

## 2. Where to put your keys

All configuration lives in **`.env.local`** (git-ignored). `.env.example` is the annotated template —
every variable is documented there with its default and what it affects.

**Required:**

| Variable | What it is |
| --- | --- |
| `ELEVENLABS_API_KEY` | Your key from <https://elevenlabs.io/app/settings/api-keys>. Sent server-side as the `xi-api-key` header. |

**Optional but useful:**

| Variable | Default | Purpose |
| --- | --- | --- |
| `ELEVENLABS_API_BASE_URL` | `https://api.elevenlabs.io` | Swap for an EU/US/India residency endpoint or a gateway. |
| `ELEVENLABS_WS_BASE_URL` | `wss://api.elevenlabs.io` | WebSocket host for realtime agent calls. |
| `ELEVENLABS_DEFAULT_VOICE_ID` | `21m00Tcm4TlvDq8ikWAM` | Voice preselected across the studio. |
| `ELEVENLABS_DEFAULT_TTS_MODEL` | `eleven_multilingual_v2` | Default `model_id` for speech. |
| `ELEVENLABS_DEFAULT_STT_MODEL` | `scribe_v2` | Default transcription model. |
| `ELEVENLABS_DEFAULT_MUSIC_MODEL` | `music_v2_5` | Default music model. |
| `ELEVENLABS_DEFAULT_SFX_MODEL` | `eleven_text_to_sound_v3` | Default sound-effects model. |
| `ELEVENLABS_DEFAULT_STS_MODEL` | `eleven_multilingual_sts_v2` | Default voice-changer model. |
| `ELEVENLABS_DEFAULT_TTV_MODEL` | `eleven_ttv_v3` | Default voice-design model. |
| `ELEVENLABS_DEFAULT_OUTPUT_FORMAT` | `mp3_44100_128` | Default container / sample rate / bitrate. |
| `ELEVENLABS_AGENT_ID` | — | Agent preselected on `/agents`. |
| `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` | — | Same id, exposed to the embeddable widget. |
| `ELEVENLABS_WEBHOOK_SECRET` | — | HMAC secret for verifying inbound webhooks. |
| `ELEVENLABS_WEBHOOK_TOLERANCE_SECONDS` | `1800` | Replay window for signed webhooks. |
| `ELEVENLABS_TIMEOUT_MS` | `600000` | Upstream timeout for long jobs (dubbing, music). |
| `ELEVENLABS_DISABLE_LOGGING` | `0` | `1` sends `enable_logging=false` (zero retention; paid plans only). |
| `NEXPLAIN_READ_ONLY` | `0` | `1` rejects every write/delete with `403`. Good for demos on a production key. |
| `NEXT_PUBLIC_APP_NAME` | `NExplain` | Product name in titles and metadata. |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Absolute base URL for OG tags and the webhook URL shown in Settings. |
| `NEXT_PUBLIC_MAX_UPLOAD_MB` | `512` | Client-side guard before a large upload is attempted. |
| `NEXT_PUBLIC_SHOW_COST_ESTIMATES` | `1` | `0` hides the price estimates in the UI. |

The live status of all of this is rendered at **`/settings`**.

### Key safety

- The key is read in exactly one place, `lib/config.ts`, which is imported **only** by server code.
- `lib/public-config.ts` holds the `NEXT_PUBLIC_*` values and is the only config module a client
  component may import, so a secret cannot be bundled into the browser by accident.
- The browser talks to `/api/*` routes in this app; those add the header and forward upstream.
- Realtime agent calls use a short-lived **signed WebSocket URL** fetched from
  `/api/agents/[id]/signed-url`, so even the live voice session never exposes the key.
- `.env.local` is in `.gitignore`.
- The studio sits behind a login, so reaching `/api/*` — and therefore the key — needs a valid session.
  The password is stored as an scrypt hash, never in plain text, and the session cookie is signed with
  `AUTH_SESSION_SECRET` and marked `HttpOnly`.

---

## 3. What is in it

### Generate
| Page | Endpoint used |
| --- | --- |
| `/text-to-speech` | `POST /v1/text-to-speech/{voice_id}` (+ `/stream`, `/with-timestamps`) |
| `/text-to-dialogue` | `POST /v1/text-to-dialogue` |
| `/voice-changer` | `POST /v1/speech-to-speech/{voice_id}` |
| `/sound-effects` | `POST /v1/sound-generation` |
| `/music` | `POST /v1/music`, `POST /v1/music/plan` |
| `/voice-design` | `POST /v1/text-to-voice/design`, `POST /v1/text-to-voice` |

### Transcribe & process
| Page | Endpoint used |
| --- | --- |
| `/speech-to-text` | `POST /v1/speech-to-text` |
| `/audio-isolation` | `POST /v1/audio-isolation` |
| `/forced-alignment` | `POST /v1/forced-alignment` |
| `/dubbing` | `POST /v1/dubbing`, status polling, dubbed media + SRT/WebVTT download |

### Voices
| Page | Endpoint used |
| --- | --- |
| `/voices` | `GET /v2/voices`, `POST /v1/voices/add` (instant cloning), edit, delete, per-voice default settings |
| `/voice-library` | `GET /v1/shared-voices`, `POST /v1/voices/add/{owner}/{voice}` |

### Agents
| Page | Endpoint used |
| --- | --- |
| `/agents` | Agent CRUD, duplicate, **live browser voice call** over WebSocket, embed snippet |
| `/conversations` | `GET /v1/convai/conversations`, transcript, analysis, recording, delete |

### Workspace
| Page | Endpoint used |
| --- | --- |
| `/studio` | Studio projects: create from text / URL / document, convert, delete |
| `/audio-native` | `POST /v1/audio-native` + embed snippet and live appearance preview |
| `/pronunciation` | Dictionaries from alias and IPA/CMU phoneme rules |
| `/history` | `GET /v1/history`, replay, bulk download (zip), delete |
| `/usage` | Subscription, credit consumption, per-day usage charts with breakdowns |
| `/models` | Static capability catalogue plus the live `GET /v1/models` list |
| `/playground` | Generic server-side proxy to **any** `/v1/` or `/v2/` endpoint, with curl export |
| `/settings` | Configuration checklist, resolved defaults, webhook URL and delivery log |

### Public pages
- `/` — product landing page.
- `/pricing` — full price table mirrored from the ElevenLabs API pricing page (read 2026-12-03), with a
  monthly cost calculator.
- `/login` — sign-in for the single account configured in `.env.local`. Every other page redirects here
  until you are signed in.

---

## 4. Project layout

```
proxy.ts                     request gate: redirects/401s anything without a session
app/
  layout.tsx                 root layout, metadata, fonts
  page.tsx                   landing page
  pricing/                   pricing page + cost calculator
  login/                     sign-in page (page.tsx) + form (form.tsx)
  actions/auth.ts            login / logout server actions
  globals.css                design tokens and component utilities (Tailwind v4)
  (studio)/                  route group: sidebar shell + every studio page
    layout.tsx               session guard, sidebar + missing-key banner, force-dynamic
    <feature>/page.tsx       server component (metadata + env defaults)
    <feature>/client.tsx     the interactive studio
  api/                       ~35 route handlers that proxy to ElevenLabs
lib/
  auth.ts                    the single account, scrypt passwords, signed session cookie
  config.ts                  server-only env (never import from a client component)
  public-config.ts           NEXT_PUBLIC_* values, client-safe
  eleven.ts                  the API client: auth, timeouts, errors, endpoint fallbacks
  route-helpers.ts           JSON/binary proxy helpers, multipart helpers
  client.ts                  browser fetch wrappers + formatters
  catalog.ts                 models, output formats, languages, audio tags, presets
  pricing.ts                 price table and cost estimators
  use-local-list.ts          localStorage-backed job lists (dubbing)
  webhook-log.ts             in-memory ring buffer of recent webhook deliveries
components/
  sidebar.tsx, nav.tsx       navigation
  ui.tsx                     cards, fields, sliders, toggles, tabs, audio result, JSON viewer
  pickers.tsx                model / output-format / language pickers
  voice-picker.tsx           shared voice list + hook
  voice-settings.tsx         stability / similarity / style / speed panel
  recorder.tsx               microphone capture
  agent-voice-chat.tsx       realtime WebSocket voice session with an agent
  site-header.tsx            marketing header and footer
```

### How a request flows

```
browser  →  proxy.ts         (no valid session? → /login, or 401 for /api/*)
         →  /api/tts  →  lib/route-helpers.proxyBinary
                      →  lib/eleven.call        (adds xi-api-key, timeout, error mapping)
                      →  https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
         ←  audio stream, piped straight back (never buffered on our side)
```

Errors are normalised: upstream problems come back as
`{ error, status, detail }` with the upstream status preserved, so the UI can show the real message
("quota exceeded", "voice not found") instead of a generic failure.

---

## 5. Notes and known limits

- **Endpoint renames.** Some ElevenLabs endpoints exist under more than one path across API generations
  (voice design, music, studio projects, dialogue). `callFirst()` in `lib/eleven.ts` tries each candidate
  and moves on only for `404`/`405`, so the app works against either generation. If an endpoint is renamed
  again, add the new path to that array — or just use `/playground`, which can reach any `/v1/` or `/v2/`
  path directly.
- **Realtime agent calls** use `ScriptProcessorNode` for microphone capture. It is deprecated but
  universally supported and gives exactly the fixed-size PCM frames the protocol wants. Audio is captured
  and played as 16 kHz PCM.
- **Dubbing job ids** are kept in `localStorage`, because the API has no "list my dubbing jobs" endpoint.
  The jobs themselves run server-side and survive a refresh; clearing browser storage only loses the
  local list, not the jobs.
- **Webhook deliveries** are logged in memory and cleared on restart. Verification is HMAC SHA-256 over
  `{timestamp}.{raw body}`; without `ELEVENLABS_WEBHOOK_SECRET` deliveries are accepted but flagged
  unverified — acceptable locally, not in production.
- **Single-account login.** `proxy.ts` gates every page and `/api` route except the landing page,
  `/pricing`, `/login`, `/api/health` and `/api/webhooks/*`; the studio layout and `getSession()` are the
  real boundary. The account is two environment variables and the session is a signed `HttpOnly` cookie —
  no database, no registration, no extra dependency. Empty `AUTH_EMAIL` and the app is open again, which
  is only ever safe on `localhost`.
- **Pricing figures** are a snapshot taken on 2026-12-03 and are shown as estimates only. Live quota and
  spend come from `/usage`, which reads your real subscription.
