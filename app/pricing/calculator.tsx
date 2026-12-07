"use client";

import { useMemo, useState } from "react";
import { PRICE_ROWS, formatUsd } from "@/lib/pricing";

const OPTIONS = PRICE_ROWS.map((r) => ({ id: r.id, label: `${r.product} — ${r.model}` }));

export function Calculator() {
  const [rowId, setRowId] = useState("tts-v4");
  const [amount, setAmount] = useState(100000);

  const row = PRICE_ROWS.find((r) => r.id === rowId)!;
  const isChars = row.unit === "1K characters";

  const max = isChars ? 2_000_000 : row.unit === "hour" ? 500 : 1000;
  const step = isChars ? 5000 : row.unit === "hour" ? 1 : 5;

  const cost = useMemo(() => {
    if (isChars) return (amount / 1000) * row.price;
    return amount * row.price;
  }, [amount, isChars, row.price]);

  const clamped = Math.min(amount, max);

  return (
    <div className="nx-card p-6 lg:p-8">
      <h3 className="text-sm font-semibold text-fg">Estimate a month</h3>
      <p className="mt-1 text-xs text-fg-dim">List prices, before any plan allowance is applied.</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <label className="nx-label" htmlFor="calc-product">
            Product
          </label>
          <select id="calc-product" className="nx-select" value={rowId} onChange={(e) => setRowId(e.target.value)}>
            {OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-relaxed text-fg-faint">{row.notes}</p>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-dim">
              {isChars ? "Characters" : row.unit === "hour" ? "Hours" : "Minutes"}
            </span>
            <span className="font-mono text-xs text-fg-soft">{clamped.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min={0}
            max={max}
            step={step}
            value={clamped}
            onChange={(e) => setAmount(Number(e.target.value))}
          />
          <input
            className="nx-input mt-3 font-mono"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")) || 0)}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">Estimated cost</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-fg">{formatUsd(cost)}</p>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-fg-faint">
          {formatUsd(row.price)} per {row.unit}
          {isChars ? " · about one minute of speech per 1,000 characters" : ""}. Prices exclude all taxes, levies and
          duties.
        </p>
      </div>
    </div>
  );
}
