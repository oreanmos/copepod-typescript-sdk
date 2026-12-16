// Generated from copepod-rust-sdk src/api/outbound_webhooks.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/outbound_webhooks.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { EventSubscription, EventSubscriptionCreate, ItemsResponse, OutboundWebhook, OutboundWebhookCreate, OutboundWebhookCreated, OutboundWebhookTestResponse, OutboundWebhookUpdate, WebhookDelivery } from '../models/index.js';

export class OutboundWebhooksApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List outbound webhooks for an app.
   */
  async listWebhooks(appId: string): Promise<ItemsResponse<OutboundWebhook>> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/webhooks`);
  }

  /**
   * Create an outbound webhook.
   */
  async createWebhook(appId: string, body: OutboundWebhookCreate): Promise<OutboundWebhookCreated> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/webhooks`, body);
  }

  /**
   * Update an outbound webhook.
   */
  async updateWebhook(appId: string, webhookId: string, body: OutboundWebhookUpdate): Promise<OutboundWebhook> {
    return this.c.patch(`api/platform/apps/${seg('app_id', appId)}/webhooks/${seg('webhook_id', webhookId)}`, body);
  }

  /**
   * Delete an outbound webhook.
   */
  async deleteWebhook(appId: string, webhookId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/webhooks/${seg('webhook_id', webhookId)}`);
  }

  /**
   * Test a webhook by sending a test payload.
   */
  async testWebhook(appId: string, webhookId: string): Promise<OutboundWebhookTestResponse> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/webhooks/${seg('webhook_id', webhookId)}/test`, {  });
  }

  /**
   * List recent deliveries for a webhook.
   */
  async listDeliveries(appId: string, webhookId: string): Promise<ItemsResponse<WebhookDelivery>> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/webhooks/${seg('webhook_id', webhookId)}/deliveries`);
  }

  /**
   * List event subscriptions for an app.
   */
  async listEventSubscriptions(appId: string): Promise<ItemsResponse<EventSubscription>> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/events/subscriptions`);
  }

  /**
   * Create an event subscription.
   */
  async createEventSubscription(appId: string, body: EventSubscriptionCreate): Promise<EventSubscription> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/events/subscriptions`, body);
  }

  /**
   * Delete an event subscription.
   */
  async deleteEventSubscription(appId: string, subId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/events/subscriptions/${seg('sub_id', subId)}`);
  }
}
