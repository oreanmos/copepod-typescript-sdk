// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Effective feature map: feature_key -> resolved value.
 */
export type FeatureMap =
  | Record<string, string>;

/**
 * A feature registered by an app in the feature catalog.
 */
export interface FeatureDefinition {
  id: string;
  app_id: string;
  key: string;
  value_type: string;
  scope: string;
  default_value: string;
  description?: string | null;
  enum_values?: string[] | null;
  billable?: boolean;
  price_cents?: number | null;
  currency?: string | null;
  mollie_addon_id?: string | null;
  display_name?: string | null;
  created: string;
}

/**
 * Input for creating a feature definition.
 */
export interface FeatureDefinitionCreate {
  key: string;
  value_type: string;
  scope: string;
  default_value: string;
  description?: string | null;
  enum_values?: string[] | null;
  billable?: boolean;
  price_cents?: number | null;
  currency?: string | null;
  mollie_addon_id?: string | null;
  display_name?: string | null;
}

/**
 * Patch payload for an existing feature definition. Each field is
 * `Some(...)` when the caller wants to set it, `None` to leave unchanged.
 * Inner `Option<T>` allows setting a column to NULL.
 */
export interface FeatureDefinitionPatch {
  billable?: boolean | null;
  price_cents?: (number | null) | null;
  currency?: (string | null) | null;
  mollie_addon_id?: (string | null) | null;
  display_name?: (string | null) | null;
  description?: (string | null) | null;
}

/**
 * A mapping from a plan to a feature value.
 */
export interface PlanFeatureMapping {
  id: string;
  plan_id: string;
  feature_key: string;
  value: string;
  created: string;
}

/**
 * Input for setting a plan feature mapping.
 */
export interface PlanFeatureMappingInput {
  feature_key: string;
  value: string;
}

/**
 * A grant of a feature value to a subject (org or user).
 */
export interface FeatureGrant {
  id: string;
  feature_def_id?: string | null;
  subject_type: string;
  subject_id: string;
  app_id: string;
  feature_key: string;
  value: string;
  source: string;
  source_id?: string | null;
  created: string;
  updated: string;
}

/**
 * Input for creating/updating a manual feature grant.
 */
export interface FeatureGrantInput {
  subject_type: string;
  subject_id: string;
  feature_key: string;
  value: string;
}

/**
 * Response from feature resolution endpoints.
 */
export interface ResolvedFeatures {
  user_id?: string | null;
  subject_type?: string | null;
  subject_id?: string | null;
  app_id: string;
  features: FeatureMap;
}
