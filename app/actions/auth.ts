"use server";

import { redirect } from "next/navigation";
import { endSession, isAuthConfigured, startSession, verifyCredentials } from "@/lib/auth";

export type LoginState = {
  error?: string;
  email?: string;
} | undefined;

/** Only allow redirecting back to a path inside this app. */
function safeNext(value: unknown): string {
  const next = typeof value === "string" ? value : "";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/login")) {
    return "/text-to-speech";
  }
  return next;
}

/** Slows brute force down a little: a short delay after every failure. */
async function penalise() {
  await new Promise((resolve) => setTimeout(resolve, 400));
}

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!isAuthConfigured()) {
    return { error: "No account is configured. Set AUTH_EMAIL and AUTH_PASSWORD_HASH in .env.local.", email };
  }
  if (!email || !password) {
    return { error: "Enter both your email and your password.", email };
  }
  if (!verifyCredentials(email, password)) {
    await penalise();
    return { error: "That email and password do not match.", email };
  }

  await startSession(email.toLowerCase());
  redirect(next);
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
