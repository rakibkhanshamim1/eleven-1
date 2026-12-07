import { NextResponse } from "next/server";
import { ElevenError, call, callFirst, getJson, type Query } from "./eleven";

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ElevenError) {
    return NextResponse.json(
      { error: err.message, status: err.status, detail: err.detail },
      { status: err.status },
    );
  }
  const message = err instanceof Error ? err.message : "Unexpected server error";
  console.error("[nexplain]", err);
  return NextResponse.json({ error: message, status: 500 }, { status: 500 });
}

/** Wraps a handler so thrown ElevenErrors become proper JSON responses. */
export function handler<A extends unknown[]>(
  fn: (...args: A) => Promise<NextResponse | Response>,
): (...args: A) => Promise<NextResponse | Response> {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Proxies a JSON GET straight through. */
export async function proxyJson(path: string, query?: Query): Promise<NextResponse> {
  const data = await getJson(path, { query });
  return NextResponse.json(data ?? {});
}

/**
 * Proxies a binary (audio/video) upstream response to the browser, keeping the
 * content type and adding a download filename.
 */
export async function proxyBinary(
  path: string,
  opts: Parameters<typeof call>[1] & { filename?: string } = {},
): Promise<Response> {
  const { filename, ...rest } = opts;
  const upstream = await call(path, { accept: "*/*", ...rest });
  const headers = new Headers();
  const type = upstream.headers.get("content-type") || "application/octet-stream";
  headers.set("content-type", type);
  headers.set("cache-control", "no-store");
  const requestId = upstream.headers.get("request-id");
  if (requestId) headers.set("x-request-id", requestId);
  const cost = upstream.headers.get("character-cost") || upstream.headers.get("x-character-cost");
  if (cost) headers.set("x-character-cost", cost);
  if (filename) headers.set("content-disposition", `inline; filename="${filename}"`);
  return new Response(upstream.body, { status: upstream.status, headers });
}

/** Reads JSON from a request, tolerating an empty body. */
export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  const text = await req.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ElevenError("Request body is not valid JSON", 400);
  }
}

/** Copies selected search params from the incoming request into a Query. */
export function pickParams(req: Request, keys: string[]): Query {
  const url = new URL(req.url);
  const out: Query = {};
  for (const key of keys) {
    const values = url.searchParams.getAll(key);
    if (values.length > 1) out[key] = values;
    else if (values.length === 1 && values[0] !== "") out[key] = values[0];
  }
  return out;
}

/** Drops undefined/null/"" so we never send empty fields upstream. */
export function clean<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }
  return out as Partial<T>;
}

/** Appends a value to FormData, JSON-encoding objects/arrays and skipping blanks. */
export function appendField(form: FormData, key: string, value: unknown) {
  if (value === undefined || value === null || value === "") return;
  if (value instanceof Blob) form.append(key, value);
  else if (typeof value === "object") form.append(key, JSON.stringify(value));
  else form.append(key, String(value));
}

/** Like proxyBinary but tries several upstream paths (renamed endpoints). */
export async function proxyBinaryFirst(
  paths: string[],
  opts: Parameters<typeof callFirst>[1] & { filename?: string } = {},
): Promise<Response> {
  const { filename, ...rest } = opts;
  const upstream = await callFirst(paths, { accept: "*/*", ...rest });
  const headers = new Headers();
  headers.set("content-type", upstream.headers.get("content-type") || "application/octet-stream");
  headers.set("cache-control", "no-store");
  const requestId = upstream.headers.get("request-id");
  if (requestId) headers.set("x-request-id", requestId);
  if (filename) headers.set("content-disposition", `inline; filename="${filename}"`);
  return new Response(upstream.body, { status: upstream.status, headers });
}
