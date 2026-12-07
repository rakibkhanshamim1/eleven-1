import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { KeyWarning } from "@/components/key-warning";
import { getSession, isAuthConfigured } from "@/lib/auth";

// Read env (API key presence, defaults) and the session cookie on every
// request, so editing .env.local and restarting is enough — no rebuild.
export const dynamic = "force-dynamic";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  // proxy.ts already redirects unauthenticated visitors; this is the check
  // that actually guards the pages, close to where they render.
  const session = isAuthConfigured() ? await getSession() : null;
  if (isAuthConfigured() && !session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar email={session?.email} />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-5 py-7 lg:px-8 lg:py-9">
          <KeyWarning />
          {children}
        </div>
      </main>
    </div>
  );
}
