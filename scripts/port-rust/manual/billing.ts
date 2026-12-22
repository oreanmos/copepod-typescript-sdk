// @imports
import { validateConsentText } from './audience.js';
// @top
function checkoutSession(raw: { payment_id: string; checkout_url: string }): CheckoutSession {
  return { ...raw, id: raw.payment_id, url: raw.checkout_url };
}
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
  /** @deprecated It sends no `Idempotency-Key`, which the server refuses with 400; use {@link createCheckoutIdempotent}. */
  async createCheckout(orgId: string, body: object): Promise<CheckoutSession> {
    return checkoutSession(await this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/billing/checkout`, body));
  }
// @method createCheckoutIdempotent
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
// @method changeAppUserPlan
  /** @deprecated It sends no `Idempotency-Key`, which the server refuses with 400; use {@link changeAppUserPlanIdempotent}. */
  async changeAppUserPlan(orgId: string, appId: string, collection: string, body: AppPlanChangeRequest): Promise<AppPlanChangeResponse> {
    return this.c.post(`${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change`, body);
  }
// @method changeAppUserPlanIdempotent
  async changeAppUserPlanIdempotent(orgId: string, appId: string, collection: string, idempotencyKey: string, body: AppPlanChangeRequest): Promise<AppPlanChangeResponse> {
    validateIdempotencyKey(idempotencyKey);
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/subscription/change`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
    });
  }
