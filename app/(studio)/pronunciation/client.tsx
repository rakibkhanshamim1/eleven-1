"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, dateLabel, errorMessage } from "@/lib/client";
import { Alert, Badge, Card, CopyButton, EmptyState, Field, JsonView, Loading, PageHeader, Select } from "@/components/ui";
import { IconBook, IconPlus, IconRefresh, IconTrash } from "@/components/icons";

interface Dictionary {
  id: string;
  name?: string;
  description?: string;
  latest_version_id?: string;
  created_by?: string;
  creation_time_unix?: number;
  version_rules_num?: number;
}

interface Rule {
  key: string;
  string_to_replace: string;
  type: "alias" | "phoneme";
  alias?: string;
  phoneme?: string;
  alphabet?: "ipa" | "cmu-arpabet";
}

function blankRule(): Rule {
  return {
    key: Math.random().toString(36).slice(2, 8),
    string_to_replace: "",
    type: "alias",
    alias: "",
    phoneme: "",
    alphabet: "ipa",
  };
}

export default function PronunciationStudio() {
  const [dicts, setDicts] = useState<Dictionary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [name, setName] = useState("Brand names");
  const [description, setDescription] = useState("How our product and people names should be read aloud.");
  const [rules, setRules] = useState<Rule[]>([
    { ...blankRule(), string_to_replace: "NExplain", alias: "en explain" },
    { ...blankRule(), string_to_replace: "Dhaka", type: "phoneme", phoneme: "ˈdɑːkə", alphabet: "ipa" },
  ]);
  const [busy, setBusy] = useState(false);
  const [inspect, setInspect] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGet<{ pronunciation_dictionaries: Dictionary[] }>("/pronunciation");
      setDicts(data.pronunciation_dictionaries ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    const payload = rules
      .filter((r) => r.string_to_replace.trim())
      .map((r) =>
        r.type === "alias"
          ? { type: "alias", string_to_replace: r.string_to_replace, alias: r.alias ?? "" }
          : { type: "phoneme", string_to_replace: r.string_to_replace, phoneme: r.phoneme ?? "", alphabet: r.alphabet ?? "ipa" },
      );
    if (!name.trim()) return setError("Name the dictionary.");
    if (!payload.length) return setError("Add at least one rule.");
    setBusy(true);
    setError(null);
    try {
      const res = await apiSend<{ id?: string }>("/pronunciation", {
        name: name.trim(),
        description: description.trim() || undefined,
        rules: payload,
      });
      setNotice(`Created “${name.trim()}”${res.id ? ` (${res.id})` : ""}. Pass its id in pronunciation_dictionary_locators when generating speech.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconBook />}
        title="Pronunciation Dictionaries"
        subtitle="Force the right reading of names, acronyms and jargon — by alias or by IPA/CMU phoneme."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load()}>
            <IconRefresh width={15} height={15} /> Refresh
          </button>
        }
      />

      {notice ? <div className="mb-5"><Alert tone="good">{notice}</Alert></div> : null}
      {error ? <div className="mb-5"><Alert title="Dictionary error">{error}</Alert></div> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title="New dictionary">
          <div className="space-y-4">
            <Field label="Name">
              <input className="nx-input" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Description">
              <input className="nx-input" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="nx-label !mb-0">Rules</span>
                <button type="button" className="nx-btn-ghost !px-2.5 !py-1 !text-xs" onClick={() => setRules((r) => [...r, blankRule()])}>
                  <IconPlus width={13} height={13} /> Add rule
                </button>
              </div>
              <div className="space-y-3">
                {rules.map((rule, i) => (
                  <div key={rule.key} className="rounded-[11px] border border-line bg-sunken p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <Select
                        value={rule.type}
                        onChange={(v) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, type: v as Rule["type"] } : r)))}
                        options={[
                          { value: "alias", label: "Alias — say it as other words" },
                          { value: "phoneme", label: "Phoneme — exact pronunciation" },
                        ]}
                      />
                      <button
                        type="button"
                        className="nx-btn-danger !px-2 !py-1 !text-xs"
                        onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}
                      >
                        <IconTrash width={13} height={13} />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        className="nx-input"
                        placeholder="Word in the text"
                        value={rule.string_to_replace}
                        onChange={(e) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, string_to_replace: e.target.value } : r)))}
                      />
                      {rule.type === "alias" ? (
                        <input
                          className="nx-input"
                          placeholder="Say it like this"
                          value={rule.alias ?? ""}
                          onChange={(e) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, alias: e.target.value } : r)))}
                        />
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_110px]">
                          <input
                            className="nx-input font-mono"
                            placeholder="ˈdɑːkə"
                            value={rule.phoneme ?? ""}
                            onChange={(e) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, phoneme: e.target.value } : r)))}
                          />
                          <Select
                            value={rule.alphabet ?? "ipa"}
                            onChange={(v) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, alphabet: v as Rule["alphabet"] } : r)))}
                            options={[
                              { value: "ipa", label: "IPA" },
                              { value: "cmu-arpabet", label: "CMU" },
                            ]}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button type="button" className="nx-btn-primary" onClick={create} disabled={busy}>
              {busy ? "Creating…" : "Create dictionary"}
            </button>
            <p className="text-xs text-fg-faint">
              Phoneme rules only apply to Eleven Flash v2, Turbo v2 and English v1. Alias rules work on every model.
            </p>
          </div>
        </Card>

        <div className="space-y-5">
          <Card title={`${dicts.length} dictionaries`}>
            {loading ? (
              <Loading />
            ) : dicts.length === 0 ? (
              <EmptyState title="No dictionaries yet">Create one on the left.</EmptyState>
            ) : (
              <div className="space-y-2.5">
                {dicts.map((d) => (
                  <div key={d.id} className="rounded-[11px] border border-line bg-sunken p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-fg">{d.name || "Untitled"}</p>
                        {d.description ? <p className="mt-0.5 text-xs text-fg-dim">{d.description}</p> : null}
                        <p className="mt-1 font-mono text-[10px] text-fg-faint">{d.id}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {d.version_rules_num !== undefined ? <Badge>{d.version_rules_num} rules</Badge> : null}
                        <CopyButton text={d.id} label="" />
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] text-fg-faint">
                      {dateLabel(d.creation_time_unix)}
                      {d.latest_version_id ? ` · version ${d.latest_version_id.slice(0, 10)}…` : ""}
                    </p>
                    <button
                      type="button"
                      className="nx-btn-ghost mt-2 !px-2.5 !py-1 !text-xs"
                      onClick={async () => setInspect(await apiGet(`/pronunciation/${d.id}`))}
                    >
                      Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Using a dictionary">
            <p className="mb-3 text-xs leading-relaxed text-fg-dim">
              Pass up to three dictionaries per Text to Speech request:
            </p>
            <pre className="overflow-auto rounded-[10px] border border-line bg-sunken p-3 font-mono text-[11px] leading-relaxed text-fg-muted">
{`{
  "text": "Welcome to NExplain.",
  "pronunciation_dictionary_locators": [
    { "pronunciation_dictionary_id": "<id>",
      "version_id": "<latest_version_id>" }
  ]
}`}
            </pre>
          </Card>

          {inspect ? (
            <Card title="Dictionary detail" actions={<button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={() => setInspect(null)}>Close</button>}>
              <JsonView data={inspect} maxHeight={320} />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
