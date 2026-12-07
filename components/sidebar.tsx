"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "./nav";
import { apiGet } from "@/lib/client";
import { IconKey } from "./icons";
import { logout } from "@/app/actions/auth";

export function Sidebar({ email }: { email?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* mobile bar */}
      <div className="flex items-center justify-between border-b border-line bg-card px-4 py-3 lg:hidden">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo /> NExplain
        </Link>
        <button type="button" className="nx-btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <aside
        className={`${open ? "block" : "hidden"} w-full shrink-0 border-r border-line bg-card lg:block lg:w-[244px]`}
      >
        <div className="sticky top-0 flex h-auto flex-col lg:h-screen">
          <div className="hidden items-center gap-2 border-b border-line px-5 py-4 lg:flex">
            <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <Logo /> NExplain
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            {NAV.map((section) => (
              <div key={section.title} className="mb-5">
                <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-faint">
                  {section.title}
                </p>
                <ul className="space-y-0.5">
                  {section.items.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(item.href + "/");
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={`flex items-center gap-2.5 rounded-[9px] px-2 py-[7px] text-[13px] transition ${
                            active
                              ? "bg-muted text-fg"
                              : "text-fg-dim hover:bg-sunken hover:text-fg-soft"
                          }`}
                        >
                          <span className={active ? "text-accent-400" : "text-fg-faint"}>{item.icon}</span>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge ? (
                            <span className="rounded border border-accent-500/40 bg-accent-500/10 px-1 text-[9px] font-semibold text-accent-400">
                              {item.badge}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <KeyStatus />
          {email ? <Account email={email} /> : null}
        </div>
      </aside>
    </>
  );
}

function Logo() {
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-accent-500/15">
      <svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" className="text-accent-400" strokeWidth="2.2" strokeLinecap="round">
        <path d="M5 9v6M10 4v16M15 7v10M20 10v4" />
      </svg>
    </span>
  );
}

function KeyStatus() {
  const [state, setState] = useState<{ configured: boolean; baseUrl: string; readOnly: boolean } | null>(null);
  useEffect(() => {
    apiGet<{ configured: boolean; baseUrl: string; readOnly: boolean }>("/health")
      .then(setState)
      .catch(() => setState(null));
  }, []);

  return (
    <div className="border-t border-line px-4 py-3 text-[11px]">
      <Link href="/settings" className="flex items-center gap-2 text-fg-dim hover:text-fg-soft">
        <IconKey width={14} height={14} />
        {state === null ? (
          <span>Checking API key…</span>
        ) : state.configured ? (
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> API key connected
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Add ELEVENLABS_API_KEY
          </span>
        )}
      </Link>
      {state?.readOnly ? <p className="mt-1 text-fg-faint">Read-only mode is on</p> : null}
    </div>
  );
}

/** Who is signed in, plus the sign-out button. */
function Account({ email }: { email: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-line px-4 py-3">
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold uppercase text-fg-dim"
        aria-hidden
      >
        {email.slice(0, 2)}
      </span>
      <span className="min-w-0 flex-1 truncate text-[11px] text-fg-dim" title={email}>
        {email}
      </span>
      <form action={logout}>
        <button type="submit" className="nx-btn-ghost !px-2 !py-1 !text-[11px]">
          Sign out
        </button>
      </form>
    </div>
  );
}
