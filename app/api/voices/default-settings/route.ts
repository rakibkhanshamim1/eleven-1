import { handler, proxyJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async () => proxyJson("/v1/voices/settings/default"));
