/**
 * In-memory ring buffer of recent webhook deliveries so the Settings page can
 * show that the integration works. Deliberately not persisted — restarting the
 * server clears it.
 */
export interface WebhookEvent {
  id: string;
  receivedAt: string;
  type: string;
  verified: boolean;
  note?: string;
  payload: unknown;
}

const MAX = 50;
const g = globalThis as unknown as { __nxWebhookLog?: WebhookEvent[] };
g.__nxWebhookLog ??= [];

export function recordWebhook(event: Omit<WebhookEvent, "id" | "receivedAt">): WebhookEvent {
  const full: WebhookEvent = {
    ...event,
    id: Math.random().toString(36).slice(2, 10),
    receivedAt: new Date().toISOString(),
  };
  g.__nxWebhookLog!.unshift(full);
  if (g.__nxWebhookLog!.length > MAX) g.__nxWebhookLog!.length = MAX;
  return full;
}

export function listWebhooks(): WebhookEvent[] {
  return g.__nxWebhookLog ?? [];
}
