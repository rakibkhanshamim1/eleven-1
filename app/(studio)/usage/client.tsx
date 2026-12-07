"use client";

import { useEffect, useMemo, useState } from "react";
import { apiGet, dateLabel, errorMessage } from "@/lib/client";
import { Alert, Card, JsonView, Loading, PageHeader, Select } from "@/components/ui";
import { IconChart, IconRefresh } from "@/components/icons";

interface Subscription {
  tier?: string;
  status?: string;
  character_count?: number;
  character_limit?: number;
  can_extend_character_limit?: boolean;
  allowed_to_extend_character_limit?: boolean;
  next_character_count_reset_unix?: number;
  voice_slots_used?: number;
  voice_limit?: number;
  professional_voice_slots_used?: number;
  professional_voice_limit?: number;
  max_voice_add_edits?: number;
  voice_add_edit_counter?: number;
  currency?: string;
  billing_period?: string;
  character_refresh_period?: string;
}

interface User {
  user_id?: string;
  first_name?: string | null;
  is_new_user?: boolean;
  xi_api_key?: string;
  subscription?: Subscription;
}

interface UsageStats {
  time: number[];
  usage: Record<string, number[]>;
}

const BREAKDOWNS = [
  { value: "", label: "Total" },
  { value: "voice", label: "By voice" },
  { value: "model", label: "By model" },
  { value: "api_keys", label: "By API key" },
  { value: "product_type", label: "By product" },
  { value: "source", label: "By source" },
];

export default function UsageStudio() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [breakdown, setBreakdown] = useState("");
  const [days, setDays] = useState("30");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const end = Date.now();
      const start = end - Number(days) * 24 * 60 * 60 * 1000;
      const [u, s] = await Promise.all([
        apiGet<User>("/user"),
        apiGet<UsageStats>("/usage", {
          start_unix: start,
          end_unix: end,
          breakdown_type: breakdown || undefined,
        }).catch(() => null),
      ]);
      setUser(u);
      setStats(s);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breakdown, days]);

  const sub = user?.subscription;
  const used = sub?.character_count ?? 0;
  const limit = sub?.character_limit ?? 0;
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  const series = useMemo(() => {
    if (!stats?.usage) return [];
    return Object.entries(stats.usage)
      .map(([key, values]) => ({ key, total: values.reduce((a, b) => a + b, 0), values }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);
  }, [stats]);

  const grandTotal = series.reduce((n, s) => n + s.total, 0);
  const maxDay = Math.max(1, ...series.flatMap((s) => s.values));

  return (
    <>
      <PageHeader
        icon={<IconChart />}
        title="Usage & Billing"
        subtitle="Credits consumed, what is left this cycle, and where it went."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> Refresh
          </button>
        }
      />

      {error ? <div className="mb-5"><Alert title="Could not load usage">{error}</Alert></div> : null}

      {loading && !user ? (
        <Loading label="Reading your subscription…" />
      ) : (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Stat label="Plan" value={sub?.tier ?? "—"} note={sub?.status} />
            <Stat
              label="Credits used"
              value={limit ? `${used.toLocaleString()} / ${limit.toLocaleString()}` : used.toLocaleString()}
              note={limit ? `${pct.toFixed(1)}% of this cycle` : undefined}
            />
            <Stat
              label="Resets"
              value={sub?.next_character_count_reset_unix ? dateLabel(sub.next_character_count_reset_unix) : "—"}
              note={sub?.character_refresh_period}
            />
            <Stat
              label="Voice slots"
              value={sub?.voice_limit ? `${sub.voice_slots_used ?? 0} / ${sub.voice_limit}` : "—"}
              note={sub?.professional_voice_limit ? `${sub.professional_voice_slots_used ?? 0} / ${sub.professional_voice_limit} professional` : undefined}
            />
          </div>

          {limit ? (
            <Card className="mb-6" title="Credit consumption this cycle">
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-accent-500 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-fg-faint">
                {(limit - used).toLocaleString()} credits remaining
                {sub?.can_extend_character_limit ? " · this plan can be extended" : ""}
              </p>
            </Card>
          ) : null}

          <Card
            className="mb-6"
            title="Usage over time"
            description="Characters (or equivalent credits) consumed per day."
            actions={
              <div className="flex items-center gap-2">
                <Select
                  value={days}
                  onChange={setDays}
                  options={[
                    { value: "7", label: "7 days" },
                    { value: "30", label: "30 days" },
                    { value: "90", label: "90 days" },
                  ]}
                />
                <Select value={breakdown} onChange={setBreakdown} options={BREAKDOWNS} />
              </div>
            }
          >
            {!stats ? (
              <p className="text-sm text-fg-dim">
                The usage endpoint returned nothing. It needs a key with analytics access on the workspace.
              </p>
            ) : series.length === 0 ? (
              <p className="text-sm text-fg-dim">No usage recorded in this window.</p>
            ) : (
              <div className="space-y-5">
                <p className="text-sm text-fg-muted">
                  <span className="text-lg font-semibold text-fg">{grandTotal.toLocaleString()}</span> credits over{" "}
                  {days} days
                </p>
                {series.map((s) => (
                  <div key={s.key}>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="text-xs text-fg-muted">{s.key === "total" ? "All usage" : s.key}</span>
                      <span className="font-mono text-xs text-fg-dim">{s.total.toLocaleString()}</span>
                    </div>
                    <div className="flex h-12 items-end gap-px">
                      {s.values.map((v, i) => (
                        <span
                          key={i}
                          title={`${stats.time?.[i] ? new Date(stats.time[i]).toLocaleDateString() : i}: ${v.toLocaleString()}`}
                          className="flex-1 rounded-t bg-accent-500/60 transition hover:bg-accent-400"
                          style={{ height: `${Math.max(1, (v / maxDay) * 100)}%` }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Subscription object">
              {sub ? <JsonView data={sub} maxHeight={360} /> : <p className="text-sm text-fg-dim">No subscription data.</p>}
            </Card>
            <Card title="Account">
              <div className="space-y-2 text-sm">
                <Row label="User id" value={user?.user_id ?? "—"} />
                <Row label="Name" value={user?.first_name ?? "—"} />
                <Row label="Billing period" value={sub?.billing_period ?? "—"} />
                <Row label="Currency" value={sub?.currency ?? "—"} />
                <Row
                  label="Voice edits"
                  value={sub?.max_voice_add_edits ? `${sub.voice_add_edit_counter ?? 0} / ${sub.max_voice_add_edits}` : "—"}
                />
              </div>
              <p className="mt-4 text-xs text-fg-faint">
                NExplain never shows your API key here — it stays on the server.
              </p>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="nx-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-faint">{label}</p>
      <p className="mt-1.5 text-xl font-semibold tracking-tight text-fg">{value}</p>
      {note ? <p className="mt-1 text-xs text-fg-faint">{note}</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-muted pb-2">
      <span className="text-xs text-fg-faint">{label}</span>
      <span className="font-mono text-xs text-fg-soft">{value}</span>
    </div>
  );
}
