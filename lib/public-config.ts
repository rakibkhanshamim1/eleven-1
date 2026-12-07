/**
 * Client-safe configuration. Only NEXT_PUBLIC_* variables live here, so this
 * module can be imported from `"use client"` components.
 * Server secrets live in `lib/config.ts`, which must never be imported client-side.
 */
export const publicConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "NExplain",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  maxUploadMb: Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB || 512),
  showCostEstimates: (process.env.NEXT_PUBLIC_SHOW_COST_ESTIMATES ?? "1") !== "0",
  agentId: process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "",
};
