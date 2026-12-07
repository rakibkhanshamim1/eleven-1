# NExplain — setup, A to Z

You have a paid ElevenLabs account. This is everything needed to take this project
from "built but idle" to "fully live", in order.

Total time: about 5 minutes. Only **Step 2** is mandatory.

---

## Step 0 — Where things stand

| | |
| --- | --- |
| Code | Complete. 24 pages, 49 API routes, builds clean. |
| API key | **Not set yet** — this is the only blocker. |
| Dev server | Run with `npm run dev`, serves on <http://localhost:3000>. |
| Config file | `.env.local` in the project root (already created, git-ignored). |
| Login | One account, set in `.env.local`. See [The login screen](#the-login-screen). |

Check the live status any time at <http://localhost:3000/settings>.

---

## Step 1 — Create an API key

1. Go to <https://elevenlabs.io/app/developers>.
2. Open the **API Keys** tab (or click **Create an API Key** under Quick Links).
3. Click **Create API Key** and fill in:
   - **Name** — something you will recognise later, e.g. `nexplain-local`.
   - **Permissions / scopes** — this project uses nearly every endpoint group, so
     give it access to all of them. If you prefer to restrict it, enable at minimum:
     Text to Speech, Speech to Text, Voices (read **and** write), Voice Generation /
     Voice Design, Speech to Speech, Sound Generation, Music, Audio Isolation,
     Dubbing, Forced Alignment, Conversational AI / Agents, Studio (Projects),
     Pronunciation Dictionaries, Audio Native, History, Models, User.
     A missing scope shows up in the app as a `401` or `403` with the scope named.
   - **Credit limit** — optional. Setting one caps what a runaway loop can spend.
     Leave it blank for the full plan allowance.
4. Copy the key. **It is shown only once.** It starts with `sk_`.

---

## Step 2 — Paste it into `.env.local` *(required)*

Open `.env.local` in the project root and put the key on the `ELEVENLABS_API_KEY` line:

```bash
ELEVENLABS_API_KEY=sk_your_key_here
```

No quotes, no spaces around the `=`, nothing after the key.

> `.env.local` is git-ignored, so the key will never be committed.
> `.env.example` is the blank annotated template and *is* committed — never put a
> real key in that one.

---

## Step 3 — Restart the dev server

Next.js usually picks up `.env.local` changes on its own, but restart to be sure:

```bash
# in the terminal running the server: press Ctrl+C
npm run dev
```

If port 3000 is stuck in use by an old process:

```bash
# find it, then stop it
ss -ltnp | grep ':3000'
kill <pid>
```

---

## Step 4 — Verify

1. Open <http://localhost:3000/settings>.
   - **API key** should read **Connected**, with a masked hint like `sk_ab…7f3c`.
   - The amber "No API key configured" banner should be gone from every page.
2. Open <http://localhost:3000/models> → **Live from API** tab.
   If the real model list loads, the key and its scopes are working.
3. Open <http://localhost:3000/usage>.
   It should show your real plan, credits used and credits remaining.

Back on <https://elevenlabs.io/app/developers>, the **Request Log** tab will now
show the requests this app is making. The Overview's "Listening for your first
request" indicator flips once the first one lands.

---

## Step 5 — First real generation

1. Go to <http://localhost:3000/text-to-speech>.
2. Pick a voice, keep the sample script, press **Generate speech**.
3. You should get a player with a Download button.

If you want to try the newest model, switch **Model** to `Eleven v4` in the
right-hand panel. To make that the default everywhere, change this line in
`.env.local` and restart:

```bash
ELEVENLABS_DEFAULT_TTS_MODEL=eleven_v4
```

Then try one or two of these to confirm the rest of the stack:

| Page | What to do |
| --- | --- |
| `/voice-library` | Add a community voice to your workspace (paid plans can use these via API; free ones cannot). |
| `/speech-to-text` | Drop in any audio file, turn on Diarize, transcribe. |
| `/sound-effects` | Type a prompt, generate. |
| `/history` | Everything you just generated should be listed and replayable. |

---

## Step 6 — Optional extras

### 6a. Voice agents

1. Go to <http://localhost:3000/agents> → **New agent**, fill in the prompt and voice, create.
2. Press **Start conversation** to talk to it in the browser (allow microphone access).
3. To have that agent preselected on every visit, copy its `agent_id` into `.env.local`:

```bash
ELEVENLABS_AGENT_ID=agent_xxxxxxxxxxxx
NEXT_PUBLIC_ELEVENLABS_AGENT_ID=agent_xxxxxxxxxxxx
```

### 6b. Webhooks

Webhooks need a URL that ElevenLabs can reach, so `localhost` will not work on its own.

1. Expose your local server:
   ```bash
   npx -y cloudflared tunnel --url http://localhost:3000
   # or: ngrok http 3000
   ```
   Copy the public `https://…` URL it prints.
2. On <https://elevenlabs.io/app/developers> → **Webhooks** tab → add an endpoint:
   ```
   https://<your-public-url>/api/webhooks/elevenlabs
   ```
3. Copy the signing secret ElevenLabs gives you into `.env.local`:
   ```bash
   ELEVENLABS_WEBHOOK_SECRET=whsec_...
   ```
4. Restart, then watch deliveries arrive at `/settings` → **Webhooks** → Recent deliveries.
   Each is marked **verified** or **unverified**.

The **Webhook log** tab on the ElevenLabs side shows the same deliveries from their end,
which is the fastest way to debug a signature mismatch.

### 6c. Safety switches

```bash
# Reject every write and delete (useful when demoing on a production key)
NEXPLAIN_READ_ONLY=1

# Zero-retention mode: tell ElevenLabs not to store your generations.
# Paid plans only — it fails on free.
ELEVENLABS_DISABLE_LOGGING=1
```

### 6d. Regional data residency

If your plan includes residency, point the app at the right endpoint:

```bash
ELEVENLABS_API_BASE_URL=https://api.eu.residency.elevenlabs.io   # or us / in
```

---

## About `npx @elevenlabs/cli@latest onboard init`

That is ElevenLabs' own onboarding helper. It installs their JavaScript SDK
(`@elevenlabs/elevenlabs-js`), writes an `ELEVENLABS_API_KEY` entry into a `.env`
file, and drops a sample script into your project.

**You do not need it here.** This project already does all of that, deliberately
differently:

| | ElevenLabs CLI scaffold | This project |
| --- | --- | --- |
| Transport | Their SDK | Direct REST through our own `/api/*` routes |
| Key location | `.env` | `.env.local` (already wired and documented) |
| Coverage | One sample call | All 49 endpoints, each with a UI |

Running it would add a dependency nothing imports and a second env file that could
shadow the one in use. If you want to experiment with it, run it in a throwaway
folder, not here.

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Every page shows the amber "No API key configured" banner | Key missing or server not restarted | Re-check Step 2, then Step 3 |
| `401 Unauthorized` | Key wrong, revoked, or has a typo | Create a fresh key |
| `403` naming a scope or permission | Key was created with restricted scopes | Edit the key's permissions, or make a new unrestricted one |
| `429` | Rate or concurrency limit hit | Wait, or lower concurrency; the plan's limit is on the pricing page |
| "quota exceeded" / `credit limit` | Plan credits or the key's own credit cap are used up | Check `/usage`, raise or clear the key's credit limit |
| Live model list is empty at `/models` | Key lacks the Models scope | Enable it on the key |
| Voice Library voices fail to add | Scope missing, or the voice has restrictions | Check the key's Voices write scope |
| An endpoint 404s | Endpoint renamed in a newer API generation | Try the exact path at `/playground`; if it works there, add it to `callFirst()` in `lib/eleven.ts` |
| Microphone does nothing in Agents | Browser blocked mic, or not on `localhost`/HTTPS | Allow mic in the site settings; `getUserMedia` needs a secure context |

---

## The login screen

The studio is private. Everything except the landing page, `/pricing` and `/login`
asks for a sign-in, and so does every `/api/*` route apart from `/api/health` and
`/api/webhooks/*` (ElevenLabs posts to that one and signs it with its own secret).

There is one account, and it lives in `.env.local` — no database, no registration:

```bash
AUTH_EMAIL=you@example.com
AUTH_PASSWORD_HASH=scrypt:16384:8:1:<salt>:<hash>
AUTH_SESSION_SECRET=<openssl rand -base64 32>
AUTH_SESSION_DAYS=7
```

### Changing the password

Generate a new hash and paste it over `AUTH_PASSWORD_HASH`, then restart the server:

```bash
node -e 'const c=require("node:crypto"),s=c.randomBytes(16).toString("hex");console.log("scrypt:16384:8:1:"+s+":"+c.scryptSync(process.argv[1],s,64,{N:16384,r:8,p:1}).toString("hex"))' 'your-new-password'
```

The hash uses `:` rather than the more usual `$` because Next.js expands `$NAME`
inside `.env` files — a `$`-separated hash is silently mangled before the app ever
reads it. For the same reason, quote any value containing `$` or `#`.

`AUTH_PASSWORD` takes a plain-text password instead, and is read only when
`AUTH_PASSWORD_HASH` is empty. It is easier to edit and strictly worse: the password
sits in the file in the clear.

### Signing out, and sessions

The sidebar footer shows who is signed in and has a **Sign out** button. A sign-in
lasts `AUTH_SESSION_DAYS` days and is kept in an `HttpOnly` signed cookie, so there
is nothing for client-side JavaScript to read or forge. Changing
`AUTH_SESSION_SECRET` — or the password — invalidates every existing session.

### Turning it off

Empty `AUTH_EMAIL` and the app goes back to being open to anyone who can reach it.
That is fine on `localhost` and nowhere else: without the login, whoever opens the
app can spend your credits.
