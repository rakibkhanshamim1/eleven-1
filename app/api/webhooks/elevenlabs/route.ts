import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverConfig } from "@/lib/config";
import { listWebhooks, recordWebhook } from "@/lib/webhook-log";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Receiver for ElevenLabs webhooks (speech-to-text completion, dubbing done,
 * agent post-call, ...).
 *
 * Signature header looks like: `t=1700000000,v0=<hex hmac>` and the signed
 * payload is `${timestamp}.${rawBody}` with ELEVENLABS_WEBHOOK_SECRET as key.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature =
    req.headers.get("elevenlabs-signature") ||
    req.headers.get("xi-signature") ||
    req.headers.get("x-elevenlabs-signature") ||
    "";

  const check = verify(raw, signature);
  if (!check.ok) {
    recordWebhook({ type: "rejected", verified: false, note: check.reason, payload: safeParse(raw) });
    return NextResponse.json({ error: check.reason }, { status: 401 });
  }

  const payload = safeParse(raw);
  const type =
    (payload && typeof payload === "object" && "type" in payload
      ? String((payload as { type: unknown }).type)
      : "unknown") || "unknown";

  recordWebhook({ type, verified: check.verified, note: check.reason, payload });
  return NextResponse.json({ received: true });
}

/** Lets the Settings page list what has arrived so far. */
export async function GET() {
  return NextResponse.json({
    secretConfigured: serverConfig.webhookSecret.length > 0,
    events: listWebhooks(),
  });
}

function verify(raw: string, header: string): { ok: boolean; verified: boolean; reason?: string } {
  const secret = serverConfig.webhookSecret;
  if (!secret) {
    return { ok: true, verified: false, reason: "No ELEVENLABS_WEBHOOK_SECRET set — accepted unverified" };
  }
  const parts = Object.fromEntries(
    header
      .split(",")
      .map((p) => p.trim().split("="))
      .filter((p) => p.length === 2) as [string, string][],
  );
  const timestamp = parts.t;
  const provided = parts.v0 || parts.v1;
  if (!timestamp || !provided) return { ok: false, verified: false, reason: "Missing or malformed signature header" };

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > serverConfig.webhookToleranceSeconds) {
    return { ok: false, verified: false, reason: "Signature timestamp outside tolerance window" };
  }

  const expected = createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, verified: false, reason: "Signature mismatch" };
  }
  return { ok: true, verified: true };
}

function safeParse(raw: string): unknown {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return raw;
  }
}
