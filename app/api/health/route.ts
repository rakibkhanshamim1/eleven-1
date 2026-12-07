import { NextResponse } from "next/server";
import { hasApiKey, serverConfig, publicConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Lets the UI tell the user what is configured without leaking the key. */
export async function GET() {
  return NextResponse.json({
    app: publicConfig.appName,
    configured: hasApiKey(),
    baseUrl: serverConfig.baseUrl,
    wsBaseUrl: serverConfig.wsBaseUrl,
    readOnly: serverConfig.readOnly,
    loggingDisabled: serverConfig.disableLogging,
    webhookSecretConfigured: serverConfig.webhookSecret.length > 0,
    defaultAgentId: serverConfig.agentId || null,
    defaults: serverConfig.defaults,
    keyHint: hasApiKey()
      ? `${serverConfig.apiKey.slice(0, 5)}…${serverConfig.apiKey.slice(-4)}`
      : null,
  });
}
