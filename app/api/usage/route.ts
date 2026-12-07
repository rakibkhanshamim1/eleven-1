import { handler, pickParams, proxyJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

/** Character usage over a time window. Defaults to the last 30 days. */
export const GET = handler(async (req: Request) => {
  const params = pickParams(req, ["start_unix", "end_unix", "breakdown_type", "aggregation_interval", "metric"]);
  const now = Date.now();
  if (!params.start_unix) params.start_unix = now - 30 * 24 * 60 * 60 * 1000;
  if (!params.end_unix) params.end_unix = now;
  return proxyJson("/v1/usage/character-stats", params);
});
