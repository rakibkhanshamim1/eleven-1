"use client";

/** Browser-side helpers for talking to our own /api routes. */

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function unwrap(res: Response) {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : typeof data === "string" && data
          ? data
          : `Request failed with ${res.status}`) || "Request failed";
    throw new ApiError(message, res.status, data);
  }
  return data;
}

function qs(params?: Record<string, string | number | boolean | undefined | null>) {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function apiGet<T = unknown>(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): Promise<T> {
  const res = await fetch(`/api${path}${qs(params)}`, { cache: "no-store" });
  return (await unwrap(res)) as T;
}

export async function apiSend<T = unknown>(
  path: string,
  body: unknown,
  method: "POST" | "PATCH" | "PUT" | "DELETE" = "POST",
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return (await unwrap(res)) as T;
}

export async function apiDelete<T = unknown>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, { method: "DELETE" });
  return (await unwrap(res)) as T;
}

export async function apiForm<T = unknown>(path: string, form: FormData): Promise<T> {
  const res = await fetch(`/api${path}`, { method: "POST", body: form });
  return (await unwrap(res)) as T;
}

export interface BinaryResult {
  blob: Blob;
  contentType: string;
  requestId: string | null;
  characterCost: string | null;
}

/** POSTs JSON or FormData and expects audio/video back. */
export async function apiBinary(path: string, body: unknown | FormData): Promise<BinaryResult> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: isForm ? undefined : { "content-type": "application/json" },
    body: isForm ? (body as FormData) : JSON.stringify(body),
  });
  if (!res.ok) {
    await unwrap(res); // throws with the parsed message
  }
  const blob = await res.blob();
  return {
    blob,
    contentType: res.headers.get("content-type") || "application/octet-stream",
    requestId: res.headers.get("x-request-id"),
    characterCost: res.headers.get("x-character-cost"),
  };
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function dateLabel(value: number | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}
