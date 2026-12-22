// @imports
import { validateConsentText } from './audience.js';
// @method deleteAppDiscountCampaign
  async deleteAppDiscountCampaign(orgId: string, appId: string, campaignId: string): Promise<JsonValue> {
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId)}/billing/discounts/${seg('campaign_id', campaignId)}` });
  }
// @method createAppBillingIntentIdempotent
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
// @method registerWithBillingIntent
  async registerWithBillingIntent(orgId: string, appId: string, collection: string, body: RegisterWithBillingIntentRequest): Promise<AuthResponse> {
    if (body.marketing_consent != null) validateConsentText(body.marketing_consent.consent_text);
    return this.c.postPublic(`${base(orgId, appId)}/auth/${seg('collection', collection)}/register-with-billing-intent`, body);
  }
// @method previewAppUserPlanChange
  async previewAppUserPlanChange(orgId: string, appId: string, collection: string, targetPlan: string): Promise<AppPlanChangePreview> {
    return this.c.json({
      method: 'GET',
      path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change-preview`,
      query: [['target_plan', targetPlan]],
    });
  }
// @method cancelAppUserPlanChange
  async cancelAppUserPlanChange(orgId: string, appId: string, collection: string): Promise<AppPlanChangeResponse> {
    return this.c.json({ method: 'DELETE', path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change` });
  }
// @method updateAppBillingSettings
  async updateAppBillingSettings(orgId: string, appId: string, body: AppBillingSettingsUpdate | AppBillingSettings): Promise<AppBillingSettings> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/billing/settings`, body);
  }
// The server names the plan `plan` and the payment `payment_id` and `checkout_url`; the Rust SDK's names are filled in.
// @method getBillingStatus
  async getBillingStatus(orgId: string): Promise<Subscription> {
    const raw = await this.c.get<Omit<Subscription, 'plan_id'> & { plan: string }>(`api/platform/orgs/${seg('org_id', orgId)}/billing`);
    return { ...raw, plan_id: raw.plan };
  }
// @method createCheckout
  /** Create a checkout session for an organization; the body is an {@link OrgCheckoutRequest}. */
  async createCheckout(orgId: string, body: object): Promise<CheckoutSession> {
    const raw = await this.c.post<{ payment_id: string; checkout_url: string }>(`api/platform/orgs/${seg('org_id', orgId)}/billing/checkout`, body);
    return { ...raw, id: raw.payment_id, url: raw.checkout_url };
  }
