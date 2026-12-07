"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions/auth";
import { Spinner } from "@/components/ui";

export function LoginForm({ next, defaultEmail }: { next: string; defaultEmail?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      <div>
        <label className="nx-label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoFocus
          required
          defaultValue={state?.email ?? defaultEmail ?? ""}
          placeholder="you@example.com"
          className="nx-input"
        />
      </div>

      <div>
        <label className="nx-label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="nx-input"
        />
      </div>

      {state?.error ? (
        <p
          role="alert"
          className="rounded-[10px] border border-rose-400/25 bg-rose-400/[0.05] px-3.5 py-2.5 text-sm text-rose-400"
        >
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="nx-btn-primary w-full justify-center">
        {pending ? (
          <>
            <Spinner /> Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </button>
    </form>
  );
}
