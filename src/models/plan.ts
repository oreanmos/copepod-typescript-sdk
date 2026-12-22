// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
export interface PlanCreate {
  name: string;
  slug: string;
  description?: string | null;
  price_monthly?: number | null;
  price_yearly?: number | null;
  features?: JsonValue | null;
  limits?: JsonValue | null;
  active?: boolean | null;
  sort_order?: number | null;
  mollie_plan_id?: string | null;
}

export interface PlanUpdate {
  name?: string | null;
  description?: string | null;
  price_monthly?: number | null;
  price_yearly?: number | null;
  features?: JsonValue | null;
  limits?: JsonValue | null;
  active?: boolean | null;
  sort_order?: number | null;
  mollie_plan_id?: string | null;
}

export interface Entitlement {
  id: string;
  /**
   * Empty in the list of an organisation, which leaves it out.
   */
  org_id?: string;
  feature_key: string;
  limit_value: string;
  source: string;
  created: string;
}

export interface EntitlementInput {
  feature_key: string;
  limit_value: string;
}
