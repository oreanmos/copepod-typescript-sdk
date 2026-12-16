// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { LeadAcquisition, MarketingConsent } from './audience.js';

/**
 * Optional country evidence sent with a billing country.
 */
export interface BillingEvidence {
  ip_country?: string | null;
}

/**
 * Public signup policy needed to decide whether billing can start in an app.
 */
export interface AppBillingSignupPolicy {
  registration_requires_billing: boolean;
  allowed_billing_countries?: string[];
  trial_requires_payment_method: boolean;
  trial_plan_slug?: string | null;
  trial_duration_days?: number | null;
}

/**
 * A started no-card trial.
 */
export interface TrialStartSummary {
  plan_slug: string;
  trial_ends_at: string;
}

/**
 * Body for starting the signed-in user's no-card trial.
 */
export interface MeTrialStartRequest {
  billing_country?: string | null;
  evidence?: BillingEvidence | null;
}

/**
 * Response of the trial start call.
 */
export interface MeTrialStartResponse {
  trial: TrialStartSummary;
}

/**
 * Body for starting the signed-in user's paid checkout.
 */
export interface MeCheckoutRequest {
  plan_slug: string;
  /**
   * `month` or `year`.
   */
  billing_interval?: string | null;
  billing_country?: string | null;
  evidence?: BillingEvidence | null;
  promo_code?: string | null;
  /**
   * HTTPS return URL; the server applies its default when omitted.
   */
  redirect_url?: string | null;
}

/**
 * Details of a `409 checkout_pending` error from `me_start_checkout`: the
 * earlier open checkout to send the user back to. Read it with
 * `CopepodError::checkout_pending_details`.
 */
export interface CheckoutPending {
  /**
   * The open payment's checkout URL, when the server still has one.
   */
  checkout_url?: string | null;
  /**
   * RFC 3339 expiry: the payment's Mollie `expiresAt`, or the session's
   * creation time plus 6 hours.
   */
  expires_at: string;
}

/**
 * Payment redirect and billing-period anchor for app-user checkout.
 */
export interface MeCheckoutResponse {
  payment_id: string;
  checkout_url: string;
  period_starts_at: string;
}

/**
 * Typed body for app registration with country and evidence.
 */
export interface AppRegisterRequest {
  email: string;
  password: string;
  name?: string | null;
  billing_country?: string | null;
  evidence?: BillingEvidence | null;
  /**
   * Marketing opt-in recorded with the account; omitted from the JSON when `None`.
   */
  marketing_consent?: MarketingConsent | null;
  /**
   * First-touch attribution recorded with the account; omitted from the JSON when `None`.
   */
  acquisition?: LeadAcquisition | null;
  /**
   * The language of the user's auth mails, stored normalised on the record;
   * omitted from the JSON when `None`.
   */
  locale?: string | null;
}

/**
 * Successful app-user registration: tokens, the created record and the
 * no-card trial the server started, if any.
 */
export interface AppRegisterResponse {
  token: string;
  refresh_token: string;
  /**
   * The created user record, as the server returns it.
   */
  record: JsonValue;
  /**
   * Present when registration started a no-card trial.
   */
  trial?: TrialStartSummary | null;
}

/**
 * Card or other payment method on the billing page and receipts. `method` is
 * Mollie's value (for example `creditcard`) or `None` when unknown.
 */
export interface MePaymentMethod {
  method?: string | null;
  brand?: string | null;
  last4?: string | null;
}

/**
 * The next scheduled charge. Present only while a Mollie subscription exists.
 */
export interface MeNextCharge {
  amount_cents: number;
  currency: string;
  due_at: string;
}

/**
 * A plan change waiting for its effective date.
 */
export interface MePendingPlanChange {
  plan_slug: string;
  effective_at?: string | null;
  kind?: string | null;
  status?: string | null;
}

/**
 * Outstanding amount while a renewal is unpaid.
 */
export interface MePastDue {
  amount_cents: number;
  currency: string;
  grace_ends_at: string;
  recovery_checkout_open: boolean;
}

/**
 * `GET .../me/billing`: one object for every subscription state. `status` is
 * `none`, `trialing`, `active`, `past_due`, `cancelled` or `expired`.
 */
export interface MeBillingSummary {
  status: string;
  plan_slug?: string | null;
  plan_name?: string | null;
  billing_interval?: string | null;
  currency?: string | null;
  trial_ends_at?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end: boolean;
  access_ends_at?: string | null;
  next_charge?: MeNextCharge | null;
  payment_method?: MePaymentMethod | null;
  pending_plan_change?: MePendingPlanChange | null;
  past_due?: MePastDue | null;
  /**
   * Whether the user has any `trial_history` row in this app (any plan): the
   * free trial is already used. Defaults to `false` against servers older
   * than this field.
   */
  trial_used?: boolean;
}

/**
 * One receipt in the caller's list. Amounts use the `_cents` convention.
 */
export interface MeReceipt {
  id: string;
  receipt_number: string;
  paid_at: string;
  kind: string;
  description: string;
  plan_slug: string;
  billing_interval: string;
  period_start?: string | null;
  period_end?: string | null;
  amount_cents: number;
  currency: string;
  refunded_cents: number;
  refunded_at?: string | null;
  status: string;
  payment_method?: MePaymentMethod | null;
}

/**
 * A page of the caller's receipts, newest first.
 */
export interface MeReceiptList {
  items: MeReceipt[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * Body of `POST .../me/billing/payment-recovery`.
 */
export interface MePaymentRecoveryRequest {
  redirect_url: string;
}

/**
 * Checkout for the outstanding amount of an open dunning episode.
 */
export interface MePaymentRecoveryResponse {
  payment_id: string;
  checkout_url: string;
  amount_cents: number;
  currency: string;
  grace_ends_at: string;
}
