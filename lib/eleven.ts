/**
 * Server-side ElevenLabs REST client.
 *
 * Every browser request goes through our own /api/* route handlers, which call
 * these helpers. The API key therefore never reaches the client.
 */
import { serverConfig, hasApiKey } from "./config";

export class ElevenError extends Error {
  status: number;
  detail: unknown;
  constructor(message: string, status = 500, detail: unknown = null) {
    super(message);
    this.name = "ElevenError";
    this.status = status;
    this.detail = detail;
  }
}

export const MISSING_KEY_MESSAGE =
  "ELEVENLABS_API_KEY is not set. Add it to .env.local and restart the dev server.";

function assertKey(): string {
  if (!hasApiKey()) throw new ElevenError(MISSING_KEY_MESSAGE, 503, { code: "missing_api_key" });
  return serverConfig.apiKey;
}

function assertWritable(method: string) {
  const mutating = ["POST", "PATCH", "PUT", "DELETE"].includes(method.toUpperCase());
  if (mutating && serverConfig.readOnly) {
    throw new ElevenError("NExplain is running in read-only mode (NEXPLAIN_READ_ONLY=1).", 403, {
      code: "read_only",
    });
  }
}

export type Query = Record<string, string | number | boolean | undefined | null | string[]>;

export function buildUrl(path: string, query?: Query): string {
  const full = new URL(serverConfig.baseUrl + (path.startsWith("/") ? path : `/${path}`));
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === "") continue;
      if (Array.isArray(v)) v.forEach((item) => full.searchParams.append(k, String(item)));
      else full.searchParams.set(k, String(v));
    }
  }
  return full.toString();
}

interface CallOptions {
  method?: string;
  query?: Query;
  json?: unknown;
  form?: FormData;
  body?: BodyInit | null;
  headers?: Record<string, string>;
  accept?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

/** Low-level call. Returns the raw Response so binary bodies can be streamed. */
export async function call(path: string, opts: CallOptions = {}): Promise<Response> {
  const method = (opts.method || "GET").toUpperCase();
  // Check read-only first so an explicitly disabled write reports that, rather
  // than a missing key, whichever is configured.
  assertWritable(method);
  const key = assertKey();

  const headers: Record<string, string> = {
    "xi-api-key": key,
    accept: opts.accept || "application/json",
    ...opts.headers,
  };

  let body: BodyInit | null | undefined = opts.body;
  if (opts.json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form; // fetch sets the multipart boundary itself
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(new Error("Upstream request timed out")),
    opts.timeoutMs ?? serverConfig.timeoutMs,
  );
  if (opts.signal) opts.signal.addEventListener("abort", () => controller.abort(), { once: true });

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      headers,
      body,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : "Network error";
    throw new ElevenError(`Could not reach the ElevenLabs API: ${message}`, 502, {
      code: "upstream_unreachable",
    });
  }
  clearTimeout(timeout);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail: unknown = text;
    try {
      detail = text ? JSON.parse(text) : null;
    } catch {
      /* keep raw text */
    }
    throw new ElevenError(extractMessage(detail) || `ElevenLabs returned ${res.status}`, res.status, detail);
  }

  return res;
}

function extractMessage(detail: unknown): string {
  if (!detail) return "";
  if (typeof detail === "string") return detail.slice(0, 600);
  if (typeof detail === "object") {
    const d = detail as Record<string, unknown>;
    const inner = d.detail;
    if (typeof inner === "string") return inner;
    if (inner && typeof inner === "object") {
      const i = inner as Record<string, unknown>;
      if (typeof i.message === "string") return i.message;
      if (typeof i.status === "string") return i.status;
    }
    if (Array.isArray(inner) && inner.length) {
      const first = inner[0] as Record<string, unknown>;
      const loc = Array.isArray(first?.loc) ? ` (${first.loc.join(".")})` : "";
      if (typeof first?.msg === "string") return first.msg + loc;
    }
    if (typeof d.message === "string") return d.message;
  }
  return "";
}

/** JSON-returning call. */
export async function getJson<T = unknown>(path: string, opts: CallOptions = {}): Promise<T> {
  const res = await call(path, opts);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

/** Binary-returning call (audio/video). */
export async function getBinary(path: string, opts: CallOptions = {}): Promise<Response> {
  return call(path, { accept: "*/*", ...opts });
}

/** Adds `enable_logging=false` when zero-retention mode is configured. */
export function loggingQuery(): Query {
  return serverConfig.disableLogging ? { enable_logging: false } : {};
}

/**
 * Some ElevenLabs endpoints were renamed between API generations (voice design,
 * studio projects, music). Try each candidate path and move on when the upstream
 * says "not found" / "method not allowed" so the app keeps working on both.
 */
export async function callFirst(paths: string[], opts: CallOptions = {}): Promise<Response> {
  let lastError: unknown;
  for (const path of paths) {
    try {
      return await call(path, opts);
    } catch (err) {
      lastError = err;
      const status = err instanceof ElevenError ? err.status : 0;
      if (status === 404 || status === 405) continue;
      throw err;
    }
  }
  throw lastError ?? new ElevenError("No candidate endpoint succeeded", 404);
}

export async function getJsonFirst<T = unknown>(paths: string[], opts: CallOptions = {}): Promise<T> {
  const res = await callFirst(paths, opts);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
