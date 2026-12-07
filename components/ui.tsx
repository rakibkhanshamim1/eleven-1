"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconCheck, IconCopy, IconDownload, IconUpload } from "./icons";

/* ------------------------------------------------------------------ layout */

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-sunken text-accent-400">
            {icon}
          </span>
        ) : null}
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
          {subtitle ? <p className="mt-1 max-w-2xl text-sm text-fg-dim">{subtitle}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`nx-card ${className}`}>
      {title || actions ? (
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            {title ? <h2 className="text-sm font-semibold text-fg">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs text-fg-dim">{description}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "new" | "warn" | "good" | "accent";
}) {
  const tones = {
    neutral: "border-line bg-sunken text-fg-muted",
    new: "border-fg/15 bg-fg/[0.06] text-fg",
    warn: "border-amber-400/30 bg-amber-400/[0.08] text-amber-400",
    good: "border-mint-400/30 bg-mint-400/[0.08] text-mint-400",
    accent: "border-fg/20 bg-fg/[0.08] text-fg",
  }[tone];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tones}`}>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ inputs */

export function Field({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div>
      <label className="nx-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1.5 text-xs text-fg-faint">{hint}</p> : null}
    </div>
  );
}

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  hint,
  format = (v: number) => v.toFixed(2),
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  format?: (v: number) => string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-fg-dim">{label}</span>
        <span className="font-mono text-xs text-fg-soft">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint ? <p className="mt-0.5 text-xs text-fg-faint">{hint}</p> : null}
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 h-5 w-9 shrink-0 rounded-full border transition ${
          checked ? "border-accent-500 bg-accent-500" : "border-line-strong bg-muted"
        }`}
      >
        <span
          className={`block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          }`}
        />
      </button>
      <span>
        <span className="block text-sm text-fg-soft">{label}</span>
        {hint ? <span className="block text-xs text-fg-faint">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Select({
  value,
  onChange,
  options,
  groups,
  placeholder,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options?: { value: string; label: string }[];
  groups?: { label: string; options: { value: string; label: string }[] }[];
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <select
      className="nx-select"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {placeholder ? <option value="">{placeholder}</option> : null}
      {options?.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
      {groups?.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function FileDrop({
  file,
  onFile,
  accept = "audio/*,video/*",
  hint,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
  accept?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      onClick={() => inputRef.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed px-4 py-8 text-center transition ${
        over ? "border-accent-500 bg-accent-500/5" : "border-line-strong bg-sunken hover:border-line-strong"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
      <IconUpload className="text-fg-dim" width={22} height={22} />
      {file ? (
        <>
          <p className="text-sm font-medium text-fg">{file.name}</p>
          <p className="text-xs text-fg-faint">{(file.size / 1024 / 1024).toFixed(2)} MB — click to replace</p>
        </>
      ) : (
        <>
          <p className="text-sm text-fg-soft">Drop a file or click to browse</p>
          {hint ? <p className="text-xs text-fg-faint">{hint}</p> : null}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ status */

export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg className="nx-spin" width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Alert({
  tone = "error",
  title,
  children,
}: {
  tone?: "error" | "warn" | "info" | "good";
  title?: string;
  children: ReactNode;
}) {
  const tones = {
    error: "border-rose-400/25 bg-rose-400/[0.05] text-rose-400",
    warn: "border-amber-400/25 bg-amber-400/[0.06] text-amber-400",
    info: "border-line bg-sunken text-fg",
    good: "border-mint-400/25 bg-mint-400/[0.06] text-mint-400",
  }[tone];
  return (
    <div className={`rounded-[10px] border px-4 py-3 text-sm ${tones}`}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={`${title ? "mt-0.5 " : ""}text-fg-soft`}>{children}</div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-dashed border-line px-6 py-10 text-center">
      <p className="text-sm font-medium text-fg-soft">{title}</p>
      {children ? <div className="mx-auto mt-1.5 max-w-md text-xs text-fg-faint">{children}</div> : null}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-fg-dim">
      <Spinner /> {label}
    </div>
  );
}

/* ------------------------------------------------------------------ actions */

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {done ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />}
      {done ? "Copied" : label}
    </button>
  );
}

/** Audio result card: player, download, metadata. */
export function AudioResult({
  url,
  filename,
  meta,
  onClear,
}: {
  url: string;
  filename: string;
  meta?: ReactNode;
  onClear?: () => void;
}) {
  return (
    <div className="nx-fade-up rounded-[12px] border border-line bg-sunken p-4">
      <audio controls src={url} preload="metadata" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-fg-faint">{meta}</div>
        <div className="flex items-center gap-2">
          <a className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" href={url} download={filename}>
            <IconDownload width={14} height={14} /> Download
          </a>
          {onClear ? (
            <button type="button" className="nx-btn-ghost !px-2.5 !py-1.5 !text-xs" onClick={onClear}>
              Clear
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition ${
            active === t.id
              ? "border-fg text-fg"
              : "border-transparent text-fg-dim hover:text-fg-soft"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function JsonView({ data, maxHeight = 420 }: { data: unknown; maxHeight?: number }) {
  const text = JSON.stringify(data, null, 2);
  return (
    <div className="relative">
      <div className="absolute right-2 top-2">
        <CopyButton text={text} label="Copy JSON" />
      </div>
      <pre
        className="overflow-auto rounded-[10px] border border-line bg-sunken p-4 pr-24 font-mono text-xs leading-relaxed text-fg-muted"
        style={{ maxHeight }}
      >
        {text}
      </pre>
    </div>
  );
}

/** Thin animated bars shown while audio is being generated. */
export function GeneratingBars() {
  return (
    <div className="flex h-10 items-center gap-1">
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className="w-1 rounded-full bg-accent-500/70"
          style={{
            height: "100%",
            animation: `nx-pulse-bar 1s ease-in-out ${i * 0.05}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/** Keeps object URLs from leaking. */
export function useObjectUrl() {
  const [url, setUrl] = useState<string | null>(null);
  const ref = useRef<string | null>(null);
  useEffect(() => {
    return () => {
      if (ref.current) URL.revokeObjectURL(ref.current);
    };
  }, []);
  const set = (blob: Blob | null) => {
    if (ref.current) URL.revokeObjectURL(ref.current);
    if (!blob) {
      ref.current = null;
      setUrl(null);
      return null;
    }
    const next = URL.createObjectURL(blob);
    ref.current = next;
    setUrl(next);
    return next;
  };
  return [url, set] as const;
}

/* ---------------------------------------------------------------- dropdown */

/**
 * Small popover used by the composer toolbar (voice and model pickers).
 * Closes on outside click or Escape; `placement` decides whether it opens
 * upwards, which is what a toolbar pinned to the bottom of a card needs.
 */
export function Dropdown({
  trigger,
  children,
  placement = "top",
  align = "left",
  width = 300,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  placement?: "top" | "bottom";
  align?: "left" | "right";
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {trigger(open)}
      </button>
      {open ? (
        <div
          className={`absolute z-50 overflow-hidden rounded-[14px] border border-line bg-card shadow-lg nx-fade-up ${
            placement === "top" ? "bottom-full mb-2" : "top-full mt-2"
          } ${align === "right" ? "right-0" : "left-0"}`}
          style={{ width, maxWidth: "min(92vw, 420px)" }}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

/** Deterministic avatar colour so a voice always looks the same. */
export function voiceGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  const a = hash;
  const b = (hash + 48) % 360;
  return `linear-gradient(135deg, hsl(${a} 62% 62%), hsl(${b} 58% 48%))`;
}
