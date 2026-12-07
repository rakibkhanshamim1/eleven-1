import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { NAV } from "@/components/nav";
import { LANGUAGES, MODELS } from "@/lib/catalog";
import { PRICE_ROWS, formatUsd } from "@/lib/pricing";
import { hasApiKey } from "@/lib/config";

export const metadata: Metadata = {
  title: "NExplain — AI voice, speech and audio platform",
};

// The hero reports whether the API key is configured, so render per request.
export const dynamic = "force-dynamic";

const HIGHLIGHTS = [
  { value: "90+", label: "languages across speech and transcription" },
  { value: "~75ms", label: "time to first byte on Flash v2.5" },
  { value: "17,000+", label: "voices in the shared library" },
  { value: "5 GB", label: "maximum file for a single transcription" },
];

export default function Home() {
  const ttsPrice = PRICE_ROWS.find((r) => r.id === "tts-flash")?.price ?? 0.04;
  const sttPrice = PRICE_ROWS.find((r) => r.id === "stt-v3")?.price ?? 0.2;
  const configured = hasApiKey();

  return (
    <>
      <SiteHeader />

      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-muted">
        <div className="nx-grid-bg absolute inset-0 opacity-60" />
        <div className="nx-glow absolute inset-x-0 top-0 h-[420px]" />
        <div className="relative mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28">
          <span className="nx-chip">
            <span className={`h-1.5 w-1.5 rounded-full ${configured ? "bg-mint-400" : "bg-amber-400"}`} />
            {configured ? "API key connected — everything is live" : "Add your API key in .env.local to go live"}
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-fg sm:text-5xl lg:text-6xl">
            Every audio model you need,
            <span className="text-accent-400"> behind one API.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-fg-dim sm:text-lg">
            Generate lifelike speech, clone and design voices, change the speaker without changing the performance,
            transcribe with speaker labels, dub video into 90+ languages, compose music and sound design, and run
            real-time voice agents — all from one studio.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/text-to-speech" className="nx-btn-primary !px-5 !py-2.5">
              Start generating
            </Link>
            <Link href="/pricing" className="nx-btn-ghost !px-5 !py-2.5">
              See pricing
            </Link>
            <Link href="/playground" className="nx-btn-ghost !px-5 !py-2.5">
              Try the API
            </Link>
          </div>

          <dl className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <div key={h.label}>
                <dt className="text-2xl font-semibold tracking-tight text-fg">{h.value}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-fg-faint">{h.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ products */}
      <section id="products" className="border-b border-muted py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">The whole toolkit</h2>
          <p className="mt-2 max-w-2xl text-sm text-fg-dim">
            Each product is a working studio page wired to the live API — not a mock-up.
          </p>

          <div className="mt-10 space-y-12">
            {NAV.slice(0, 4).map((section) => (
              <div key={section.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-faint">{section.title}</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group nx-card p-5 transition hover:border-accent-500/50 hover:bg-sunken"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-sunken text-accent-400">
                        {item.icon}
                      </span>
                      <p className="mt-3.5 flex items-center gap-2 text-sm font-semibold text-fg">
                        {item.label}
                        <span className="translate-x-0 text-fg-faint transition group-hover:translate-x-0.5 group-hover:text-accent-400">
                          →
                        </span>
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-fg-dim">{item.blurb}</p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- models */}
      <section className="border-b border-muted py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Pick your trade-off</h2>
          <p className="mt-2 max-w-2xl text-sm text-fg-dim">
            Expressive or instant, broadcast or telephony. Same API shape across all of them.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {MODELS.filter((m) => m.family === "tts" && m.badge !== "deprecated")
              .slice(0, 6)
              .map((m) => (
                <div key={m.id} className="nx-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-fg">{m.name}</p>
                    {m.badge === "new" ? (
                      <span className="rounded-full border border-accent-500/40 bg-accent-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-accent-400">
                        new
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-dim">{m.blurb}</p>
                  <p className="mt-3 font-mono text-[11px] text-accent-400">{m.id}</p>
                </div>
              ))}
          </div>
          <div className="mt-6">
            <Link href="/models" className="nx-link text-sm">
              Full model catalogue →
            </Link>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- languages */}
      <section id="languages" className="border-b border-muted py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Speak to everyone</h2>
          <p className="mt-2 max-w-2xl text-sm text-fg-dim">
            Text to Speech, Speech to Text and Dubbing all cross languages — including Bengali, Hindi, Urdu, Tamil and
            Arabic.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <span key={l.code} className="nx-chip">
                {l.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- pricing */}
      <section className="border-b border-muted py-20">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="nx-card overflow-hidden">
            <div className="grid gap-8 p-8 md:grid-cols-2 lg:p-12">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                  Pay for the audio you actually make
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-fg-dim">
                  From {formatUsd(ttsPrice)} per thousand characters of speech and {formatUsd(sttPrice)} per hour of
                  transcription, billed per second with no minimum. Subscriptions include a monthly allowance; pay as you
                  go has no commitment.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/pricing" className="nx-btn-primary">
                    Compare every plan
                  </Link>
                  <Link href="/usage" className="nx-btn-ghost">
                    Check your usage
                  </Link>
                </div>
              </div>
              <div className="space-y-2.5">
                {PRICE_ROWS.filter((r) =>
                  ["tts-v4", "tts-flash", "stt-v3", "music", "voice-changer", "dub-v1"].includes(r.id),
                ).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-[10px] border border-line bg-sunken px-4 py-3"
                  >
                    <div>
                      <p className="text-sm text-fg-soft">{r.product}</p>
                      <p className="text-[11px] text-fg-faint">{r.model}</p>
                    </div>
                    <p className="font-mono text-sm text-fg">
                      {formatUsd(r.price)}
                      <span className="text-fg-faint"> /{r.unit}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- cta */}
      <section className="py-20">
        <div className="mx-auto max-w-3xl px-5 text-center lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
            {configured ? "You're all set." : "One line of config away."}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fg-dim">
            {configured
              ? "Your key is loaded. Open the studio and start generating."
              : "Drop your ElevenLabs API key into .env.local as ELEVENLABS_API_KEY, restart the dev server, and every page in this app goes live."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/text-to-speech" className="nx-btn-primary !px-5 !py-2.5">
              Open the studio
            </Link>
            <Link href="/settings" className="nx-btn-ghost !px-5 !py-2.5">
              Configuration checklist
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
