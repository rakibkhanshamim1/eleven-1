import { hasApiKey, serverConfig } from "@/lib/config";

/** Rendered once per studio page: tells the user what is still missing. */
export function KeyWarning() {
  if (hasApiKey()) return null;
  return (
    <div className="mb-6 rounded-[12px] border border-amber-400/30 bg-amber-400/[0.07] px-5 py-4">
      <p className="text-sm font-semibold text-amber-400">No API key configured</p>
      <p className="mt-1 text-sm text-fg-muted">
        The whole app is wired up and ready — it just needs a key. Open{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-fg-soft">.env.local</code>, set{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-fg-soft">ELEVENLABS_API_KEY</code>, then
        restart the dev server. Requests currently go to{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-fg-soft">{serverConfig.baseUrl}</code>.
      </p>
    </div>
  );
}
