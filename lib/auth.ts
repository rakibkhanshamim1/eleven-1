/**
 * Single-user authentication for NExplain.
 *
 * Everything here runs on the server only. There is no database: the one
 * allowed account lives in the environment (`AUTH_EMAIL` plus either
 * `AUTH_PASSWORD_HASH` or `AUTH_PASSWORD`), and the session is a signed
 * cookie — no extra npm dependency, only `node:crypto`.
 *
 * Do not import this file from a `"use client"` component.
 */

import { cookies } from "next/headers";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export const SESSION_COOKIE = "nx_session";

/** Days a session cookie stays valid. */
const SESSION_DAYS = Number(process.env.AUTH_SESSION_DAYS) > 0 ? Number(process.env.AUTH_SESSION_DAYS) : 7;
const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

export type Session = {
  /** The signed-in email address. */
  email: string;
  /** Issued-at, seconds since epoch. */
  iat: number;
  /** Expiry, seconds since epoch. */
  exp: number;
};

/* --------------------------------------------------------------- config */

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

export const authConfig = {
  email: env("AUTH_EMAIL").toLowerCase(),
  passwordHash: env("AUTH_PASSWORD_HASH"),
  /** Plain-text fallback, handy for a quick local start. */
  password: env("AUTH_PASSWORD"),
  secret: env("AUTH_SESSION_SECRET"),
  sessionDays: SESSION_DAYS,
};

/**
 * True when a login can actually succeed. With no account configured the
 * app stays open, so a fresh clone without `.env.local` is not bricked.
 */
export function isAuthConfigured(): boolean {
  return (
    authConfig.email.length > 0 &&
    (authConfig.passwordHash.length > 0 || authConfig.password.length > 0)
  );
}

/** The key used to sign session cookies. */
function signingKey(): string {
  if (authConfig.secret) return authConfig.secret;
  // Fall back to deriving one from the credentials so sessions still work if
  // AUTH_SESSION_SECRET was never set. Changing the password then logs
  // everyone out, which is the behaviour you want anyway.
  return `nexplain:${authConfig.email}:${authConfig.passwordHash || authConfig.password}`;
}

/* ------------------------------------------------------------ passwords */

/** Constant-time compare of two strings of any length. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) {
    // Still burn a comparison so the timing does not leak the length.
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

/**
 * Hashes a password in the format stored in `AUTH_PASSWORD_HASH`:
 *   scrypt:<N>:<r>:<p>:<salt-hex>:<hash-hex>
 *
 * Colons, not the more usual `$`: Next.js expands `$NAME` in `.env` files, so
 * a `$`-separated hash would be silently mangled before it ever got here.
 */
export function hashPassword(password: string): string {
  const N = 16384;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, { N, r, p }).toString("hex");
  return `scrypt:${N}:${r}:${p}:${salt}:${hash}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, nRaw, rRaw, pRaw, salt, expected] = parts;
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) return false;
  let actual: string;
  try {
    actual = scryptSync(password, salt, expected.length / 2, { N, r, p, maxmem: 128 * N * r * 2 }).toString("hex");
  } catch {
    return false;
  }
  return safeEqual(actual, expected);
}

/** Checks a submitted email + password against the configured account. */
export function verifyCredentials(email: string, password: string): boolean {
  if (!isAuthConfigured()) return false;
  const emailOk = safeEqual(email.trim().toLowerCase(), authConfig.email);
  const passwordOk = authConfig.passwordHash
    ? verifyPasswordHash(password, authConfig.passwordHash)
    : safeEqual(password, authConfig.password);
  // Both checks always run, so a wrong email and a wrong password cost the same.
  return emailOk && passwordOk;
}

/* ------------------------------------------------------------- sessions */

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url");
}

/** Builds a signed session token for an email address. */
export function createSessionToken(email: string, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const session: Session = { email, iat, exp: iat + SESSION_MAX_AGE };
  const payload = b64url(JSON.stringify(session));
  return `${payload}.${sign(payload)}`;
}

/**
 * Verifies a session token's signature and expiry.
 * Returns the session, or null when the token is missing, tampered with,
 * expired, or no longer matches the configured account.
 */
export function verifySessionToken(token: string | undefined | null): Session | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!safeEqual(signature, sign(payload))) return null;

  let session: Session;
  try {
    session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
  } catch {
    return null;
  }
  if (typeof session?.email !== "string" || typeof session?.exp !== "number") return null;
  if (session.exp * 1000 <= Date.now()) return null;
  // The account may have been changed in the environment since sign-in.
  if (session.email.toLowerCase() !== authConfig.email) return null;
  return session;
}

/** Reads and verifies the session of the current request. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Cookie options shared by sign-in and sign-out. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

/** Signs the user in by setting the session cookie. Server Actions / Route Handlers only. */
export async function startSession(email: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(email), {
    ...sessionCookieOptions(),
    maxAge: SESSION_MAX_AGE,
  });
}

/** Signs the user out. Server Actions / Route Handlers only. */
export async function endSession(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}
