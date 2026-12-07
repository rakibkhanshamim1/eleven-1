import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, isAuthConfigured } from "@/lib/auth";
import { LoginForm } from "./form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the NExplain studio.",
};

// The session cookie is read on every request.
export const dynamic = "force-dynamic";

function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) {
    return "/text-to-speech";
  }
  return next;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const configured = isAuthConfigured();

  // Already signed in — no reason to show the form again.
  if (configured && (await getSession())) redirect(next);

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-[15px] font-semibold tracking-tight text-fg">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-accent-500/15">
            <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" className="text-accent-400" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 9v6M10 4v16M15 7v10M20 10v4" />
            </svg>
          </span>
          NExplain
        </Link>

        <div className="nx-card p-6">
          <h1 className="text-lg font-semibold tracking-tight text-fg">Sign in</h1>
          <p className="mt-1 mb-5 text-sm text-fg-dim">
            The studio is private. Use the account from your <code className="font-mono text-xs">.env.local</code>.
          </p>

          {configured ? (
            <LoginForm next={next} />
          ) : (
            <div className="rounded-[10px] border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-3 text-sm text-amber-400">
              <p className="font-semibold">No account configured</p>
              <p className="mt-1 text-fg-soft">
                Set <code className="font-mono text-xs">AUTH_EMAIL</code> and{" "}
                <code className="font-mono text-xs">AUTH_PASSWORD_HASH</code> in{" "}
                <code className="font-mono text-xs">.env.local</code>, then restart the dev server. Until then the
                studio stays open to anyone who can reach it.
              </p>
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-fg-faint">
          <Link href="/" className="transition hover:text-fg-dim">
            ← Back to the homepage
          </Link>
        </p>
      </div>
    </main>
  );
}
