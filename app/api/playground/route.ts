import { NextResponse } from "next/server";
import { ElevenError, call } from "@/lib/eleven";
import { handler, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

interface PlaygroundBody {
  method?: string;
  path?: string;
  query?: Record<string, string>;
  body?: unknown;
}

const ALLOWED = /^\/v[12]\//;
const METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE"];

/**
 * Generic, key-safe proxy used by the API Playground page. Any ElevenLabs
 * endpoint can be reached without the key ever leaving the server.
 */
export const POST = handler(async (req: Request) => {
  const input = await readJson<PlaygroundBody>(req);
  const method = (input.method || "GET").toUpperCase();
  const path = (input.path || "").trim();

  if (!METHODS.includes(method)) throw new ElevenError(`Method ${method} is not allowed`, 400);
  if (!ALLOWED.test(path)) throw new ElevenError("Path must start with /v1/ or /v2/", 400);
  if (path.includes("..")) throw new ElevenError("Path may not contain '..'", 400);

  const started = Date.now();
  const res = await call(path, {
    method,
    query: input.query,
    json: method === "GET" || input.body === undefined || input.body === null ? undefined : input.body,
    accept: "*/*",
  });

  const contentType = res.headers.get("content-type") || "";
  const elapsedMs = Date.now() - started;

  if (contentType.includes("application/json") || contentType.includes("text/")) {
    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      /* leave as text */
    }
    return NextResponse.json({
      status: res.status,
      contentType,
      elapsedMs,
      requestId: res.headers.get("request-id"),
      body: parsed,
    });
  }

  const buffer = await res.arrayBuffer();
  return NextResponse.json({
    status: res.status,
    contentType,
    elapsedMs,
    requestId: res.headers.get("request-id"),
    binary: true,
    byteLength: buffer.byteLength,
    base64: Buffer.from(buffer).toString("base64"),
  });
});
