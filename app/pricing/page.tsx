import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { EXTRAS, FAQ, PRICE_ROWS, STT_ADDONS, TIERS, formatCount, formatUsd } from "@/lib/pricing";
import { Calculator } from "./calculator";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Flexible pricing for speech, transcription, music, dubbing and voice agents.",
};

const PRODUCT_ORDER = [
  "Text to Speech",
  "Speech to Text",
  "Realtime (Speech to Speech)",
  "Speech Engine",
  "Music",
  "Voice Isolator",
  "Voice Changer",
  "Sound Effects",
  "Dubbing v1",
  "Dubbing v2",
];

export default function PricingPage() {
  const grouped = PRODUCT_ORDER.map((product) => ({
    product,
    rows: PRICE_ROWS.filter((r) => r.product === product),
  })).filter((g) => g.rows.length);

  return (
    <>
      <SiteHeader />

      <section className="relative overflow-hidden border-b border-muted">
        <div className="nx-glow absolute inset-x-0 top-0 h-[320px]" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 lg:px-8 lg:py-20">
          <span className="nx-chip">API pricing</span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
            Flexible pricing for your needs
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-fg-dim">
            Subscribe for a monthly allowance, or pay as you go with no commitment. Every product below is billed per
            unit at the rates shown, and all prices exclude taxes.
          </p>
        </div>
      </section>

      {/* ----------------------------------------------------------- tier grid */}
      <section className="border-b border-muted py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
            {TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`nx-card flex flex-col p-5 ${
                  "popular" in tier && tier.popular ? "border-accent-500/60 bg-accent-500/[0.04]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-fg">{tier.name}</p>
                  {"popular" in tier && tier.popular ? (
                    <span className="rounded-full border border-accent-500/40 bg-accent-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-accent-400">
                      popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-fg">
                  {tier.price === 0 ? "Free" : `$${tier.price}`}
                  {tier.price > 0 ? <span className="text-xs font-normal text-fg-faint"> /mo</span> : null}
                </p>
                {"promo" in tier && tier.promo ? (
                  <p className="mt-1 text-[11px] text-accent-400">{tier.promo}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-fg-faint">{"note" in tier ? tier.note : " "}</p>
                )}
                <Link href="/text-to-speech" className="nx-btn-ghost mt-5 w-full !text-xs">
                  {tier.cta}
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[EXTRAS.payg, EXTRAS.startupGrant, EXTRAS.enterprise].map((box) => (
              <div key={box.title} className="nx-card p-5">
                <p className="text-sm font-semibold text-fg">{box.title}</p>
                <ul className="mt-3 space-y-1.5">
                  {box.bullets.map((b) => (
                    <li key={b} className="flex gap-2 text-xs leading-relaxed text-fg-dim">
                      <span className="text-accent-400">•</span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- calculator */}
      <section className="border-b border-muted py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <Calculator />
        </div>
      </section>

      {/* ------------------------------------------------------- product tables */}
      <section className="border-b border-muted py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg">Price per product</h2>
          <p className="mt-2 text-sm text-fg-dim">
            The <span className="text-fg-soft">Included</span> columns show the monthly allowance on each plan, in the
            row&apos;s own unit.
          </p>

          <div className="mt-8 space-y-10">
            {grouped.map(({ product, rows }) => (
              <div key={product}>
                <h3 className="mb-3 text-sm font-semibold text-fg">{product}</h3>
                <div className="overflow-x-auto rounded-[12px] border border-line">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead className="bg-sunken text-fg-dim">
                      <tr>
                        <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wide">Model</th>
                        <th className="px-4 py-2.5 text-[11px] font-medium uppercase tracking-wide">Price</th>
                        {TIERS.map((t) => (
                          <th key={t.id} className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-wide">
                            {t.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id} className="border-t border-muted align-top">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-fg">{row.model}</span>
                              {row.badge === "new" ? (
                                <span className="rounded border border-accent-500/40 bg-accent-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-accent-400">
                                  new
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-fg-faint">{row.notes}</p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-fg">
                            {formatUsd(row.price)}
                            <span className="text-fg-faint"> /{row.unit}</span>
                          </td>
                          {TIERS.map((t, i) => (
                            <td key={t.id} className="whitespace-nowrap px-3 py-3 font-mono text-xs text-fg-muted">
                              {row.included ? formatCount(row.included[i] ?? null) : "—"}
                              {row.included && row.included[i] !== null && row.includedUnit ? (
                                <span className="block text-[10px] text-fg-faint">{row.includedUnit}</span>
                              ) : null}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <h3 className="mb-3 text-sm font-semibold text-fg">Speech to Text add-ons</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STT_ADDONS.map((a) => (
                <div key={a.name} className="nx-card p-4">
                  <p className="text-xs text-fg-muted">{a.name}</p>
                  <p className="mt-1.5 font-mono text-sm text-fg">
                    {formatUsd(a.price)}
                    <span className="text-fg-faint"> /{a.unit}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-8 text-xs leading-relaxed text-fg-faint">
            Included minutes for realtime products are estimates based on typical token usage; actual minutes vary with
            conversation length and tool use. Burst pricing applies to connected audio above your concurrency limit.
            Dubbing is billed per source minute per target language.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------------ faq */}
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-5 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg">Questions</h2>
          <div className="mt-6 divide-y divide-muted">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="cursor-pointer list-none text-sm font-medium text-fg">
                  <span className="mr-2 text-accent-400 transition group-open:rotate-90 inline-block">›</span>
                  {item.q}
                </summary>
                <p className="mt-2.5 pl-5 text-sm leading-relaxed text-fg-dim">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/text-to-speech" className="nx-btn-primary">
              Start generating
            </Link>
            <Link href="/usage" className="nx-btn-ghost">
              See your current usage
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
