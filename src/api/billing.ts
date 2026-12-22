// Generated from copepod-rust-sdk src/api/billing.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/billing.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg, validateSegment } from '../core/path.js';
import { base } from '../core/routes.js';
import { validateIdempotencyKey } from '../core/validate.js';
import { validateConsentText } from './audience.js';
import type { AiUsageCheckRequest, AiUsageCheckResponse, AiUsageReportRequest, AiUsageReportResponse, AiUsageStatus, AppBillingCatalog, AppBillingSettings, AppBillingSettingsUpdate, AppPlanChangePreview, AppPlanChangeRequest, AppPlanChangeResponse, AuthResponse, BillingIntentCheckoutRequest, BillingIntentCheckoutResponse, BillingIntentCreate, BillingIntentResponse, CheckoutSession, DiscountCampaign, DiscountCampaignInput, Plan, RegisterWithBillingIntentRequest, Subscription } from '../models/index.js';

function checkoutSession(raw: { payment_id: string; checkout_url: string }): CheckoutSession {
  return { ...raw, id: raw.payment_id, url: raw.checkout_url };
}

export class BillingApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get billing/subscription status for an organization.
   */
  async getBillingStatus(orgId: string): Promise<Subscription> {
    const raw = await this.c.get<Omit<Subscription, 'plan_id'> & { plan: string }>(`api/platform/orgs/${seg('org_id', orgId)}/billing`);
    return { ...raw, plan_id: raw.plan };
  }

  /**
   * Create a checkout session for an organization; the body is a `crate::OrgCheckoutRequest`.
   *
   * `idempotency_key` is 1-160 ASCII letters, digits or `.:_-`. Keep it with the order: after a lost
   * response or a 503 `billing_reconciliation_required`, send the same key and body again, because
   * a new key can charge twice.
   */
  /**
   * Create a checkout session for an organization; the body is an {@link OrgCheckoutRequest}.
   *
   * `idempotencyKey` is 1-160 ASCII letters, digits or `.:_-`. Keep it with the order: after a lost response or a
   * 503 `billing_reconciliation_required`, send the same key and body again, because a new key can charge twice.
   */
  async createCheckoutIdempotent(orgId: string, idempotencyKey: string, body: object): Promise<CheckoutSession> {
    validateIdempotencyKey(idempotencyKey);
    return checkoutSession(
      await this.c.json({
        method: 'POST',
        path: `api/platform/orgs/${seg('org_id', orgId)}/billing/checkout`,
        headers: { 'Idempotency-Key': idempotencyKey },
        json: body,
      }),
    );
  }

  /**
   * Create a checkout session without an `Idempotency-Key`, which the server refuses with 400.
   */
  /** @deprecated It sends no `Idempotency-Key`, which the server refuses with 400; use {@link createCheckoutIdempotent}. */
  async createCheckout(orgId: string, body: object): Promise<CheckoutSession> {
    return checkoutSession(await this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/billing/checkout`, body));
  }

  /**
   * List available plans for an organization: the platform's plans, which are
   * the same for every one. The server has no plan list below an
   * organization, so `org_id` is checked but not sent.
   */
  async listPlans(orgId: string): Promise<Plan[]> {
    validateSegment('org_id', orgId);
    return this.c.get('api/platform/plans');
  }

  /**
   * Update the plan for a subscription.
   */
  async updatePlan(orgId: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/billing/plan`, body);
  }

  /**
   * Cancel the subscription for an organization.
   */
  async cancelSubscription(orgId: string): Promise<void> {
    return this.c.postEmpty(`api/platform/orgs/${seg('org_id', orgId)}/billing/cancel`, {  });
  }

  /**
   * List payment history for an organization.
   */
  async listPayments(orgId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/billing/payments`);
  }

  /**
   * Get usage metrics for an organization.
   */
  async getUsage(orgId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/usage`);
  }

  /**
   * Update entitlements for an organization (billing context).
   */
  async updateBillingEntitlements(orgId: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/billing/entitlements`, body);
  }

  /**
   * Fetch the public app billing catalog.
   */
  async getAppBillingCatalog(orgId: string, appId: string): Promise<AppBillingCatalog> {
    return this.c.getPublic(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/catalog`);
  }

  /**
   * Fetch app billing signup/trial settings.
   */
  async getAppBillingSettings(orgId: string, appId: string): Promise<AppBillingSettings> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/settings`);
  }

  /**
   * Update app billing signup/trial settings.
   *
   * Send an `AppBillingSettingsUpdate` to change only the
   * fields you set: unset fields are not sent and the server keeps them. An
   * `AppBillingSettings` body also works, but it
   * re-sends every older field as read (`trial_plan_slug: None` clears it).
   */
  async updateAppBillingSettings(orgId: string, appId: string, body: AppBillingSettingsUpdate | AppBillingSettings): Promise<AppBillingSettings> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/settings`, body);
  }
// The server names the plan `plan` and the payment `payment_id` and `checkout_url`; the Rust SDK's names are filled in.

  /**
   * List app discount campaigns.
   */
  async listAppDiscountCampaigns(orgId: string, appId: string): Promise<DiscountCampaign[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/discounts`);
  }

  /**
   * Create an app discount campaign.
   */
  async createAppDiscountCampaign(orgId: string, appId: string, body: DiscountCampaignInput): Promise<DiscountCampaign> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/discounts`, body);
  }

  /**
   * Update an app discount campaign.
   */
  async updateAppDiscountCampaign(orgId: string, appId: string, campaignId: string, body: DiscountCampaignInput): Promise<DiscountCampaign> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/discounts/${seg('campaign_id', campaignId)}`, body);
  }

  /**
   * Delete an app discount campaign.
   */
  async deleteAppDiscountCampaign(orgId: string, appId: string, campaignId: string): Promise<JsonValue> {
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId)}/billing/discounts/${seg('campaign_id', campaignId)}` });
  }

  /**
   * Create a public pre-registration billing intent.
   */
  async createAppBillingIntent(orgId: string, appId: string, body: BillingIntentCreate): Promise<BillingIntentResponse> {
    return this.c.postPublic(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/intents`, body);
  }

  /**
   * Create or recover an intent using a caller-persisted operation key.
   * Reuse the key and unchanged body after response loss. A different body
   * with the same key returns an API conflict; this method never retries it.
   */
  async createAppBillingIntentIdempotent(orgId: string, appId: string, idempotencyKey: string, body: BillingIntentCreate): Promise<BillingIntentResponse> {
    validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId)}/billing/intents/recoverable`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
      auth: 'none',
      idempotent: true,
    });
  }

  /**
   * Fetch a public pre-registration billing intent.
   */
  async getAppBillingIntent(orgId: string, appId: string, intentId: string): Promise<BillingIntentResponse> {
    return this.c.getPublic(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/intents/${seg('intent_id', intentId)}`);
  }

  /**
   * Start Mollie checkout for a pre-registration billing intent.
   */
  async checkoutAppBillingIntent(orgId: string, appId: string, intentId: string, body: BillingIntentCheckoutRequest): Promise<BillingIntentCheckoutResponse> {
    return this.c.postPublic(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/intents/${seg('intent_id', intentId)}/checkout`, body);
  }

  /**
   * Register an app user by consuming a paid billing intent.
   */
  async registerWithBillingIntent(orgId: string, appId: string, collection: string, body: RegisterWithBillingIntentRequest): Promise<AuthResponse> {
    if (body.marketing_consent != null) validateConsentText(body.marketing_consent.consent_text);
    return this.c.postPublic(`${base(orgId, appId)}/auth/${seg('collection', collection)}/register-with-billing-intent`, body);
  }

  /**
   * Preview an app-user plan change using the caller's app-user bearer token.
   */
  async previewAppUserPlanChange(orgId: string, appId: string, collection: string, targetPlan: string): Promise<AppPlanChangePreview> {
    return this.c.json({
      method: 'GET',
      path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change-preview`,
      query: [['target_plan', targetPlan]],
    });
  }

  /**
   * Submit an app-user plan change using the caller's app-user bearer token.
   *
   * `idempotency_key` is 1-160 ASCII letters, digits or `.:_-`. Keep it with the order: after a lost
   * response or a 503 `billing_reconciliation_required`, send the same key and body again, because
   * a new key can charge twice.
   *
   * A 503 `billing_reconciliation_required` (`crate::CopepodError::is_billing_reconciliation_required`;
   * older servers send the 503 without a code) means the outcome at the payment provider is
   * unknown. A `redirect_url` is checked as on checkout (400 with no code if not HTTPS, 422
   * `redirect_url_not_allowed` if the origin is not allowed).
   */
  async changeAppUserPlanIdempotent(orgId: string, appId: string, collection: string, idempotencyKey: string, body: AppPlanChangeRequest): Promise<AppPlanChangeResponse> {
    validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
    });
  }

  /**
   * Submit an app-user plan change without an `Idempotency-Key`, which the server refuses with 400.
   */
  /** @deprecated It sends no `Idempotency-Key`, which the server refuses with 400; use {@link changeAppUserPlanIdempotent}. */
  async changeAppUserPlan(orgId: string, appId: string, collection: string, body: AppPlanChangeRequest): Promise<AppPlanChangeResponse> {
    return this.c.post(`${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change`, body);
  }

  /**
   * Cancel the current app-user's scheduled downgrade.
   */
  async cancelAppUserPlanChange(orgId: string, appId: string, collection: string): Promise<AppPlanChangeResponse> {
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change` });
  }

  /**
   * Cancel the current app user's active subscription.
   */
  async cancelCurrentAppSubscription(orgId: string, appId: string, collection: string): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/subscription/cancel`, {  });
  }

  /**
   * Fetch the current app user's hosted AI usage status.
   */
  async getCurrentAiUsage(orgId: string, appId: string, collection: string): Promise<AiUsageStatus> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/ai-usage`);
  }

  /**
   * Check whether a hosted AI request is allowed for the current app user.
   */
  async checkCurrentAiUsage(orgId: string, appId: string, collection: string, body: AiUsageCheckRequest): Promise<AiUsageCheckResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/ai-usage/check`, body);
  }

  /**
   * Report hosted AI token usage for the current app user.
   */
  async reportCurrentAiUsage(orgId: string, appId: string, collection: string, body: AiUsageReportRequest): Promise<AiUsageReportResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/ai-usage/report`, body);
  }
}
