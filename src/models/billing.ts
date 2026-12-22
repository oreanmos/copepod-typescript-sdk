// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { LeadAcquisition, MarketingConsent } from './audience.js';
import type { AppBillingSignupPolicy, BillingEvidence } from './billing_self_service.js';
import type { CreditTopup } from './credits.js';

/**
 * The billing status of an organisation: its plan, and what the plan allows.
 */
export interface Subscription {
  /**
   * Empty: the server does not send it.
   */
  id?: string;
  /**
   * Empty: the server does not send it.
   */
  org_id?: string;
  /**
   * The plan's slug, `free` without a subscription. `plan` on the wire.
   */
  plan_id: string;
  status: string;
  entitlements?: SubscriptionEntitlement[];
  current_period_end?: string | null;
  /**
   * The Unix epoch: the server does not send it.
   */
  created?: string;
  /**
   * As `Subscription::created`.
   */
  updated?: string;
}

/**
 * One thing an organisation's plan allows.
 */
export interface SubscriptionEntitlement {
  feature_key: string;
  limit_value: string;
}

/**
 * Body of `crate::CopepodClient::create_checkout_idempotent`. The price must be the active plan's.
 */
export interface OrgCheckoutRequest {
  /**
   * The plan's slug.
   */
  plan: string;
  /**
   * The plan's monthly price, in cents.
   */
  amount_cents: number;
  /**
   * Three-letter ISO code, as the plan has it.
   */
  currency: string;
  redirect_url?: string | null;
}

/**
 * An older checkout body. The server refuses it with 422; send `OrgCheckoutRequest`.
 */
export interface CheckoutRequest {
  plan_id: string;
  success_url?: string | null;
  cancel_url?: string | null;
}

/**
 * A checkout session returned by the API.
 */
export interface CheckoutSession {
  /**
   * The payment's id. `payment_id` on the wire.
   */
  id: string;
  /**
   * Where to send the customer. `checkout_url` on the wire.
   */
  url: string;
}

/**
 * A billing plan.
 */
export interface Plan {
  id: string;
  name: string;
  description?: string | null;
  price?: number | null;
  interval?: string | null;
  slug?: string | null;
  /**
   * In cents.
   */
  price_monthly?: number | null;
  /**
   * In cents.
   */
  price_yearly?: number | null;
  currency?: string | null;
  /**
   * Free-form JSON: an object of settings, or a list of feature names.
   */
  features?: JsonValue;
  limits?: JsonValue;
  active?: boolean | null;
  sort_order?: number | null;
}

export interface AppBillingCatalog {
  plans: AppBillingPlan[];
  addons: AppBillingAddon[];
  discounts?: AppBillingDiscount[];
  /**
   * Public signup policy; absent on servers that predate it.
   */
  signup?: AppBillingSignupPolicy | null;
}

export interface AppBillingPlan {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_monthly: number;
  price_yearly?: number | null;
  currency: string;
  features?: JsonValue;
  included_addons?: string[];
  active: boolean;
  sort_order: number;
}

export interface AppBillingAddon {
  feature_key: string;
  display_name: string;
  description?: string | null;
  price_cents: number;
  currency: string;
  included_in_plans?: string[];
}

export interface AppBillingDiscount {
  id: string;
  name: string;
  code?: string | null;
  auto_apply: boolean;
  show_on_pricing?: boolean;
  discount_type: string;
  discount_value: number;
  duration_cycles: number;
  applies_to_plan_slugs?: string[];
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface BillingIntentCreate {
  email: string;
  plan_slug: string;
  addon_keys?: string[];
  promo_code?: string | null;
  success_url?: string | null;
  cancel_url?: string | null;
  collection?: string | null;
  /**
   * Recurring interval, `month` or `year`.
   */
  billing_interval?: string | null;
  /**
   * ISO 3166-1 alpha-2 billing country.
   */
  billing_country?: string | null;
  /**
   * Optional country evidence.
   */
  evidence?: BillingEvidence | null;
}

export interface BillingIntentCheckoutRequest {
  redirect_url?: string | null;
}

export interface BillingIntentResponse {
  id: string;
  org_id: string;
  app_id: string;
  email: string;
  plan_slug: string;
  addon_keys: string[];
  amount_cents: number;
  base_recurring_amount_cents?: number;
  discount_amount_cents?: number;
  recurring_amount_cents?: number;
  currency: string;
  status: string;
  checkout_url?: string | null;
  mollie_customer_id?: string | null;
  mollie_subscription_id?: string | null;
  trial_duration_days?: number | null;
  trial_ends_at?: string | null;
  first_charge_at?: string | null;
  discount_campaign_id?: string | null;
  discount_code?: string | null;
  expires_at?: string | null;
  /**
   * Recurring interval selected for the intent, when the server reports it.
   */
  billing_interval?: string | null;
  created: string;
  updated: string;
}

export interface BillingIntentCheckoutResponse {
  intent_id: string;
  payment_id?: string | null;
  checkout_url?: string | null;
  status: string;
}

/**
 * Body for registering an app user against a billing intent.
 */
export interface RegisterWithBillingIntentRequest {
  billing_intent_id: string;
  email: string;
  password: string;
  name?: string | null;
  /**
   * Marketing opt-in recorded with the account; omitted from the JSON when `None`.
   */
  marketing_consent?: MarketingConsent | null;
  /**
   * First-touch attribution recorded with the account; omitted from the JSON when `None`.
   */
  acquisition?: LeadAcquisition | null;
}

/**
 * An app's billing signup and trial settings: the answer to the settings GET.
 *
 * It also works as a PUT body, but then it re-sends every older field as read (for example
 * `trial_plan_slug: None` clears the stored plan slug, and `Some(stored)` identity values are
 * validated again by the server). To change one setting, send an `AppBillingSettingsUpdate`
 * instead: it only carries the keys you set.
 */
export interface AppBillingSettings {
  registration_requires_billing?: boolean;
  trial_authorization_amount_cents?: number;
  trial_grace_days?: number;
  allowed_billing_countries?: string[];
  /**
   * Defaults to `true` (card required) when the server omits it.
   */
  trial_requires_payment_method?: boolean;
  trial_plan_slug?: string | null;
  /**
   * Name shown on payment descriptions. `None` is omitted from a PUT, so the server keeps
   * the stored value. An empty or whitespace-only `Some` clears it on the server.
   */
  statement_name?: string | null;
  /**
   * Page the buyer returns to after sign-up checkout. `None` is omitted from a PUT, so the
   * server keeps the stored value. An empty or whitespace-only `Some` clears it on the server.
   */
  signup_return_url?: string | null;
  /**
   * Mollie profile the app sells under. `None` is omitted from a PUT, so the server keeps
   * the stored value. An empty or whitespace-only `Some` clears it on the server.
   *
   * A server without Mollie profile support drops this key silently (the PUT still answers
   * 200), so check the value in the returned settings.
   */
  mollie_profile_id?: string | null;
}

/**
 * The recommended body for `update_app_billing_settings`: every key the server's PUT accepts,
 * each optional. An unset field (`None`) is never sent, so the server keeps its stored value.
 *
 * ```
 * # use copepod_sdk::AppBillingSettingsUpdate;
 * let body = AppBillingSettingsUpdate {
 *     statement_name: Some("Shop".into()),
 *     ..Default::default()
 * };
 * assert_eq!(serde_json::to_string(&body).unwrap(), r#"{"statement_name":"Shop"}"#);
 * ```
 *
 * Sending an empty or whitespace-only string for `statement_name`, `signup_return_url` or
 * `mollie_profile_id` clears that value on the server. This type has no way to send an
 * explicit `null` (clearing `trial_plan_slug` or `billing_manage_url`).
 */
export interface AppBillingSettingsUpdate {
  /**
   * Whether registration needs a billing intent.
   */
  registration_requires_billing?: boolean | null;
  /**
   * Amount authorised at trial start, in cents.
   */
  trial_authorization_amount_cents?: number | null;
  /**
   * Days of grace after a trial.
   */
  trial_grace_days?: number | null;
  /**
   * Countries a buyer may bill from.
   */
  allowed_billing_countries?: string[] | null;
  /**
   * Whether a trial needs a payment method.
   */
  trial_requires_payment_method?: boolean | null;
  /**
   * Plan slug a trial starts on.
   */
  trial_plan_slug?: string | null;
  /**
   * Whether lifecycle emails are sent.
   */
  lifecycle_emails_enabled?: boolean | null;
  /**
   * Page the lifecycle emails link to for managing billing.
   */
  billing_manage_url?: string | null;
  /**
   * Days before renewal a reminder is sent.
   */
  renewal_reminder_days?: number | null;
  /**
   * Name shown on payment descriptions.
   */
  statement_name?: string | null;
  /**
   * Page the buyer returns to after sign-up checkout.
   */
  signup_return_url?: string | null;
  /**
   * Mollie profile the app sells under. A server without Mollie profile support drops this
   * key silently, so check the returned settings.
   */
  mollie_profile_id?: string | null;
}

export interface DiscountCampaign {
  id: string;
  org_id: string;
  app_id: string;
  name: string;
  code?: string | null;
  active: boolean;
  auto_apply: boolean;
  show_on_pricing?: boolean;
  discount_type: string;
  discount_value: number;
  duration_cycles: number;
  applies_to_plan_slugs?: string[];
  starts_at?: string | null;
  ends_at?: string | null;
  max_redemptions?: number | null;
  per_email_limit: number;
  created: string;
  updated: string;
}

export interface DiscountCampaignInput {
  name: string;
  code?: string | null;
  active?: boolean;
  auto_apply?: boolean;
  show_on_pricing?: boolean;
  discount_type: string;
  discount_value: number;
  duration_cycles: number;
  applies_to_plan_slugs?: string[];
  starts_at?: string | null;
  ends_at?: string | null;
  max_redemptions?: number | null;
  per_email_limit?: number;
}

/**
 * Query for previewing an app-user subscription plan change.
 */
export interface AppPlanChangePreviewQuery {
  target_plan: string;
}

/**
 * Request body for applying an app-user subscription plan change.
 */
export interface AppPlanChangeRequest {
  target_plan: string;
  accepted_terms_version?: string | null;
  accepted_immediate_service?: boolean;
  accepted_price?: boolean;
  redirect_url?: string | null;
}

/**
 * Pending app-user plan change returned with plan-change previews.
 */
export interface PendingAppPlanChange {
  target_plan: string;
  direction: string;
  status: string;
  effective_at: string;
}

/**
 * Server-calculated preview for app-user subscription plan changes.
 */
export interface AppPlanChangePreview {
  current_plan: string;
  target_plan: string;
  direction: string;
  current_period_start: string;
  current_period_end: string;
  old_recurring_cents: number;
  new_recurring_cents: number;
  prorated_charge_cents: number;
  currency: string;
  effective_at: string;
  checkout_required: boolean;
  pending_change?: PendingAppPlanChange | null;
}

/**
 * Result of submitting or cancelling an app-user plan change.
 */
export interface AppPlanChangeResponse {
  status: string;
  preview: AppPlanChangePreview;
  checkout_url?: string | null;
  payment_id?: string | null;
}

export interface AiUsageStatus {
  period_start: string;
  period_end: string;
  currency: string;
  budget_cents: number;
  used_cents: number;
  remaining_cents: number;
  remaining_ratio: number;
  allowed_models: string[];
  default_model?: string | null;
  suggested_model?: string | null;
  /**
   * Credits left across the monthly allowance and top-ups (equals
   * `remaining_cents`). Absent on servers without the credit ledger.
   */
  credit_remaining_total?: number | null;
  /**
   * Unexpired top-up grants. Absent on servers without the credit ledger.
   */
  credit_topups?: CreditTopup[] | null;
}

export interface AiUsageCheckRequest {
  model: string;
  estimated_input_tokens?: number | null;
  estimated_output_tokens?: number | null;
  usage_unit?: string | null;
  estimated_input_units?: number | null;
  estimated_output_units?: number | null;
}

export interface AiUsageCheckResponse {
  allowed: boolean;
  reason?: string | null;
  status: AiUsageStatus;
}

export interface AiUsageReportRequest {
  model: string;
  operation: string;
  input_tokens: number;
  output_tokens: number;
  usage_unit?: string | null;
  input_units?: number | null;
  output_units?: number | null;
  estimated?: boolean;
  /**
   * Stable identifier used to deduplicate retries of this usage report.
   */
  request_id: string;
  /**
   * Ledger kind: `ai` (the default when absent) or `ai:<name>`.
   * `connector:*` kinds are refused here; use the credits report instead.
   */
  kind?: string | null;
}

export interface AiUsageReportResponse {
  event_id: string;
  cost_micro_eur: number;
  status: AiUsageStatus;
}
