/**
 * Request gate for the NExplain studio.
 *
 * Next.js 16 renamed the `middleware` convention to `proxy`; it runs on the
 * Node.js runtime, so `node:crypto` session verification works here.
 *
 * This is an optimistic check: it only verifies the signed session cookie, no
 * I/O. Pages and route handlers still read the session themselves through
 * `getSession()`, which is the real authorization boundary.
 */

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isAuthConfigured, verifySessionToken } from "@/lib/auth";

/** Marketing pages anyone may see. */
const PUBLIC_PAGES = new Set(["/", "/pricing", "/login"]);

/** Endpoints that must stay reachable without a session. */
const PUBLIC_API_PREFIXES = [
  "/api/health", // the sidebar key indicator
  "/api/webhooks", // ElevenLabs posts here, signed with its own secret
];

export function proxy(req: NextRequest) {
  // With no account configured the app behaves exactly as it did before.
  if (!isAuthConfigured()) return NextResponse.next();

  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (isApi && PUBLIC_API_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }
  if (!isApi && PUBLIC_PAGES.has(pathname)) {
    // Signed-in visitors land straight in the studio instead of the login form.
    if (pathname === "/login" && verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
      return NextResponse.redirect(new URL("/text-to-speech", req.nextUrl));
    }
    return NextResponse.next();
  }

  if (verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  // An unauthenticated fetch should get JSON, not an HTML login page.
  if (isApi) {
    return NextResponse.json(
      { error: "Not signed in", status: 401 },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const login = new URL("/login", req.nextUrl);
  login.searchParams.set("next", pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except Next internals and static assets in /public.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|mp3|wav|txt|xml)$).*)"],
};
