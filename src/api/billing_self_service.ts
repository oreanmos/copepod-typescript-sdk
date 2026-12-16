// Generated from copepod-rust-sdk src/api/billing_self_service.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/billing_self_service.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateIdempotencyKey } from '../core/validate.js';
import type { MeBillingSummary, MeCheckoutRequest, MeCheckoutResponse, MePaymentRecoveryRequest, MePaymentRecoveryResponse, MeReceiptList, MeTrialStartRequest, MeTrialStartResponse } from '../models/index.js';

function meBase(orgId: string, appId: string, collection: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me`;
}

export class BillingSelfServiceApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Start the signed-in app user's no-card trial.
   *
   * `POST api/platform/orgs/{org}/apps/{app}/auth/{collection}/me/subscription/trial`
   * with the app-user bearer token. Errors: `billing_country_not_supported`
   * (422), `subscription_exists` (409), `trial_already_used` (409),
   * `trial_unavailable` (422; also returned when the app is in card-trial
   * mode and offers no no-card trial). Older servers return 404.
   */
  async meStartTrial(orgId: string, appId: string, collection: string, body: MeTrialStartRequest): Promise<MeTrialStartResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/subscription/trial`, body);
  }

  /**
   * Start a paid checkout for the signed-in app user.
   *
   * `POST .../auth/{collection}/me/subscription/checkout` with the app-user
   * bearer token and an `Idempotency-Key` (1-160 ASCII letters, digits,
   * `.:_-`); reuse the key and unchanged body to recover a lost response. A 503
   * `billing_reconciliation_required` (`CopepodError::is_billing_reconciliation_required`;
   * older servers send the 503 without a code) means the outcome at the payment provider is
   * unknown: check it, then send the same request again.
   * A present `redirect_url` must be non-empty; current servers require it
   * (missing or empty is a 400 with no error code), and it must be an absolute HTTPS URL (400
   * otherwise; plain `http` only for localhost). Errors: 422 `redirect_url_not_allowed` (HTTPS,
   * but not one of the app's redirect origins); 422
   * `billing_interval_unavailable`, `billing_country_not_supported`,
   * `discount_code_invalid`, `discount_code_exhausted`; 409
   * `subscription_active` (a paid subscription is already active or in
   * grace, or the user has a live Mollie subscription, including a card
   * trial); 409 when the `Idempotency-Key` was already used with a
   * different body; 409 `checkout_pending` while an earlier checkout is open
   * and its Mollie payment has not expired (a replay with the same key and
   * body still returns the original response). The `checkout_pending` body
   * carries `checkout_url` (nullable) and `expires_at` at its top level;
   * read them with `CopepodError::checkout_pending_details`.
   * Invalid arguments fail offline. Older
   * servers return 404.
   */
  async meStartCheckout(orgId: string, appId: string, collection: string, idempotencyKey: string, body: MeCheckoutRequest): Promise<MeCheckoutResponse> {
    validateIdempotencyKey(idempotencyKey);
    if (body.redirect_url != null && body.redirect_url.trim() === '') {
      throw CopepodError.invalidArgument('redirect_url must not be empty');
    }
    return this.c.json({
      method: 'POST',
      path: `${meBase(orgId, appId, collection)}/subscription/checkout`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
      idempotent: true,
    });
  }

  /**
   * Billing summary of the signed-in app user, covering every subscription
   * state (`none`, `trialing`, `active`, `past_due`, `cancelled`, `expired`).
   *
   * `GET .../auth/{collection}/me/billing` with the app-user bearer token.
   * `next_charge` is null unless a Mollie subscription exists. Another
   * app's token is a 401. Older servers return 404.
   */
  async meBillingSummary(orgId: string, appId: string, collection: string): Promise<MeBillingSummary> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/billing`);
  }

  /**
   * The signed-in app user's receipts, newest first.
   *
   * `GET .../me/billing/receipts` with the app-user bearer token. `limit`
   * must be 1-100 and `offset` 0 or more (the server answers 400
   * otherwise); both are validated offline and sent only when `Some`. The
   * server defaults are limit 50, offset 0. Older servers return 404.
   */
  async meListReceipts(orgId: string, appId: string, collection: string, limit?: number | null, offset?: number | null): Promise<MeReceiptList> {
    if (limit != null && !(limit >= 1 && limit <= 100)) throw CopepodError.invalidArgument('limit must be between 1 and 100');
    if (offset != null && offset < 0) throw CopepodError.invalidArgument('offset must be 0 or more');
    return this.c.json({ method: 'GET', path: `${meBase(orgId, appId, collection)}/billing/receipts`, query: { limit, offset } });
  }

  /**
   * One of the caller's receipts as a standalone HTML page.
   *
   * `GET .../me/billing/receipts/{receipt_id}` with the app-user bearer
   * token. `receipt_id` must be non-empty and use only `[A-Za-z0-9_-]`. Errors: 404
   * `receipt_not_found` (also for another user's or app's receipt). Older
   * servers return 404 without that code.
   */
  async meGetReceiptHtml(orgId: string, appId: string, collection: string, receiptId: string): Promise<string> {
    if (!/^[A-Za-z0-9_-]+$/.test(receiptId)) {
      throw CopepodError.invalidArgument("receipt_id must be non-empty and use only ASCII letters, digits, '-' or '_'");
    }
    return this.c.text({ method: 'GET', path: `${meBase(orgId, appId, collection)}/billing/receipts/${seg('receipt_id', receiptId)}` });
  }

  /**
   * Start a checkout for the outstanding amount of a past-due subscription.
   *
   * `POST .../me/billing/payment-recovery` with the app-user bearer token
   * and an `Idempotency-Key` (1-160 ASCII letters, digits, `.:_-`). While
   * the episode's earlier recovery payment is open the same checkout is
   * returned. `redirect_url` must be non-empty (and an absolute HTTPS URL
   * server-side; unlike other routes, a URL that is not HTTPS is also 422
   * `redirect_url_not_allowed`, not a 400). A 503 `billing_reconciliation_required`
   * (`CopepodError::is_billing_reconciliation_required`; older servers send the 503 without
   * a code) means the outcome at the payment provider is unknown: check it, then send the same
   * request again. Errors: 409 `not_past_due`, `recovery_unavailable`,
   * `recovery_processing` (a recovery payment is being processed; poll
   * `CopepodClient::me_billing_summary`); 422 `redirect_url_not_allowed`.
   * While past due, `me_start_checkout` answers 409 `subscription_past_due`.
   * Older servers return 404.
   */
  async meStartPaymentRecovery(orgId: string, appId: string, collection: string, idempotencyKey: string, body: MePaymentRecoveryRequest): Promise<MePaymentRecoveryResponse> {
    validateIdempotencyKey(idempotencyKey);
    if (body.redirect_url.trim() === '') throw CopepodError.invalidArgument('redirect_url must not be empty');
    return this.c.json({
      method: 'POST',
      path: `${meBase(orgId, appId, collection)}/billing/payment-recovery`,
      headers: { 'Idempotency-Key': idempotencyKey },
      json: body,
      idempotent: true,
    });
  }
}
