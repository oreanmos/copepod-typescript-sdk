// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface OutboundWebhook {
  id: string;
  app_id: string;
  url: string;
  events?: string[];
  active: boolean;
  description: string;
  created: string;
  updated: string;
}

/**
 * A newly created outbound webhook and its signing secret.
 *
 * `secret` is disclosed exactly once and is absent from list and update
 * responses.
 */
export interface OutboundWebhookCreated extends OutboundWebhook {
  secret: string;
}

export interface OutboundWebhookCreate {
  url: string;
  events?: string[];
  description?: string;
}

export interface OutboundWebhookUpdate {
  url?: string | null;
  events?: string[] | null;
  active?: boolean | null;
  description?: string | null;
}

export interface WebhookDelivery {
  id: string;
  webhook_id: string;
  event_type: string;
  payload: string;
  status: string;
  response_code?: number | null;
  response_body?: string | null;
  attempts: number;
  next_retry?: string | null;
  created: string;
}

/**
 * Result of queuing a test delivery for an outbound webhook.
 */
export interface OutboundWebhookTestResponse {
  webhook_id: string;
  url: string;
  delivery: WebhookDelivery;
}

export interface EventSubscription {
  id: string;
  app_id: string;
  event_pattern: string;
  handler_type: string;
  handler_config: string;
  created: string;
}

export interface EventSubscriptionCreate {
  event_pattern: string;
  handler_type: string;
  handler_config?: string;
}
