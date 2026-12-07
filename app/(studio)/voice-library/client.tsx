"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, errorMessage } from "@/lib/client";
import { LANGUAGES } from "@/lib/catalog";
import { Alert, Badge, Card, EmptyState, Field, Loading, PageHeader, Select } from "@/components/ui";
import { IconLibrary, IconPlus, IconRefresh } from "@/components/icons";
import { useVoices } from "@/components/voice-picker";

interface SharedVoice {
  voice_id: string;
  public_owner_id: string;
  name: string;
  description?: string | null;
  preview_url?: string | null;
  category?: string;
  gender?: string;
  age?: string;
  accent?: string;
  language?: string;
  use_case?: string;
  descriptive?: string;
  cloned_by_count?: number;
  free_users_allowed?: boolean;
  featured?: boolean;
}

const GENDERS = ["male", "female", "neutral"];
const AGES = ["young", "middle_aged", "old"];
const CATEGORIES = ["professional", "high_quality", "famous"];
const USE_CASES = [
  "narrative_story", "conversational", "characters_animation", "social_media",
  "entertainment_tv", "advertisement", "informative_educational",
];

export default function VoiceLibraryStudio() {
  const { invalidate } = useVoices();
  const [voices, setVoices] = useState<SharedVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [accent, setAccent] = useState("");
  const [language, setLanguage] = useState("");
  const [category, setCategory] = useState("");
  const [useCase, setUseCase] = useState("");

  const load = useCallback(
    async (nextPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiGet<{ voices: SharedVoice[]; has_more?: boolean }>("/voice-library", {
          page: nextPage,
          page_size: 24,
          search: search.trim() || undefined,
          gender: gender || undefined,
          age: age || undefined,
          accent: accent || undefined,
          language: language || undefined,
          category: category || undefined,
          use_cases: useCase || undefined,
        });
        setVoices(data.voices ?? []);
        setHasMore(Boolean(data.has_more));
        setPage(nextPage);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [search, gender, age, accent, language, category, useCase],
  );

  useEffect(() => {
    void load(0);
  }, [load]);

  async function addVoice(voice: SharedVoice) {
    setAdding(voice.voice_id);
    setNotice(null);
    setError(null);
    try {
      await apiSend("/voice-library", {
        public_owner_id: voice.public_owner_id,
        voice_id: voice.voice_id,
        new_name: voice.name,
      });
      invalidate();
      setNotice(`Added “${voice.name}” to My Voices.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAdding(null);
    }
  }

  return (
    <>
      <PageHeader
        icon={<IconLibrary />}
        title="Voice Library"
        subtitle="Thousands of community and professional voices. Audition, then add one to your workspace in a click."
        actions={
          <button type="button" className="nx-btn-ghost" onClick={() => void load(page)}>
            <IconRefresh width={15} height={15} /> Refresh
          </button>
        }
      />

      <Card title="Filters" className="mb-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Field label="Search">
            <input
              className="nx-input"
              value={search}
              placeholder="Name, accent, vibe…"
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
          <Field label="Gender">
            <Select value={gender} onChange={setGender} placeholder="Any" options={GENDERS.map((g) => ({ value: g, label: g }))} />
          </Field>
          <Field label="Age">
            <Select value={age} onChange={setAge} placeholder="Any" options={AGES.map((a) => ({ value: a, label: a.replace("_", " ") }))} />
          </Field>
          <Field label="Accent">
            <input className="nx-input" value={accent} placeholder="british, indian, australian…" onChange={(e) => setAccent(e.target.value)} />
          </Field>
          <Field label="Language">
            <Select
              value={language}
              onChange={setLanguage}
              placeholder="Any"
              options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
            />
          </Field>
          <Field label="Category">
            <Select
              value={category}
              onChange={setCategory}
              placeholder="Any"
              options={CATEGORIES.map((c) => ({ value: c, label: c.replace("_", " ") }))}
            />
          </Field>
          <Field label="Use case">
            <Select
              value={useCase}
              onChange={setUseCase}
              placeholder="Any"
              options={USE_CASES.map((u) => ({ value: u, label: u.replace(/_/g, " ") }))}
            />
          </Field>
          <div className="flex items-end">
            <button type="button" className="nx-btn-primary w-full" onClick={() => void load(0)}>
              Apply filters
            </button>
          </div>
        </div>
      </Card>

      {notice ? <div className="mb-5"><Alert tone="good">{notice}</Alert></div> : null}
      {error ? <div className="mb-5"><Alert title="Library error">{error}</Alert></div> : null}

      {loading ? (
        <Loading label="Browsing the library…" />
      ) : voices.length === 0 ? (
        <EmptyState title="No voices matched those filters">Loosen a filter and try again.</EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {voices.map((voice) => (
            <div key={`${voice.public_owner_id}-${voice.voice_id}`} className="nx-card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">{voice.name}</p>
                  <p className="mt-0.5 text-xs text-fg-faint">
                    {[voice.gender, voice.age?.replace("_", " "), voice.accent, voice.language].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {voice.featured ? <Badge tone="new">Featured</Badge> : voice.category ? <Badge>{voice.category.replace("_", " ")}</Badge> : null}
              </div>

              {voice.description ? (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-fg-dim">{voice.description}</p>
              ) : null}

              {voice.preview_url ? <audio className="mt-3" controls src={voice.preview_url} preload="none" /> : null}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {voice.use_case ? <span className="nx-chip">{voice.use_case.replace(/_/g, " ")}</span> : null}
                {voice.descriptive ? <span className="nx-chip">{voice.descriptive}</span> : null}
                {voice.cloned_by_count ? <span className="nx-chip">{voice.cloned_by_count.toLocaleString()} uses</span> : null}
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <span className="font-mono text-[10px] text-fg-faint">{voice.voice_id.slice(0, 14)}…</span>
                <button
                  type="button"
                  className="nx-btn-accent !px-3 !py-1.5 !text-xs"
                  onClick={() => void addVoice(voice)}
                  disabled={adding !== null}
                >
                  <IconPlus width={13} height={13} />
                  {adding === voice.voice_id ? "Adding…" : "Add to workspace"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button type="button" className="nx-btn-ghost" onClick={() => void load(Math.max(0, page - 1))} disabled={page === 0 || loading}>
          ← Previous
        </button>
        <span className="text-xs text-fg-faint">Page {page + 1}</span>
        <button type="button" className="nx-btn-ghost" onClick={() => void load(page + 1)} disabled={!hasMore || loading}>
          Next →
        </button>
      </div>
    </>
  );
}
