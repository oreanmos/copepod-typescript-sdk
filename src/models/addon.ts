// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Per-plan declaration of which addons are bundled at no extra cost.
 */
export interface PlanAddon {
  plan_id: string;
  feature_key: string;
  included_by_default: boolean;
  created: string;
}

/**
 * Input for setting plan addon inclusions in bulk.
 */
export interface PlanAddonInput {
  feature_key: string;
  included_by_default?: boolean;
}

/**
 * A purchased addon line on an org's subscription.
 */
export interface SubscriptionAddon {
  id: string;
  org_id: string;
  app_id: string;
  feature_key: string;
  status: string;
  price_cents: number;
  currency: string;
  started: string;
  cancelled?: string | null;
  mollie_line_id?: string | null;
  created: string;
  updated: string;
}

/**
 * Body for adding an addon to an org's subscription.
 */
export interface SubscriptionAddonInput {
  feature_key: string;
}

/**
 * Compact catalog row, as returned by `GET /orgs/.../apps/.../addons`.
 */
export interface AddonCatalogEntry {
  feature_key: string;
  display_name: string;
  description?: string | null;
  price_cents: number;
  currency: string;
  mollie_addon_id?: string | null;
  included_in_plan?: boolean | null;
}

/**
 * App-published feature manifest. Apps that want to be addon-aware should
 * expose this at `GET /__copepod/feature-manifest` and copepod will sync it
 * after every successful deploy.
 */
export interface FeatureManifest {
  app_slug: string;
  schema_version: number;
  features: ManifestFeature[];
}

/**
 * One feature entry in a `FeatureManifest`.
 */
export interface ManifestFeature {
  key: string;
  value_type: string;
  scope: string;
  default_value: string;
  description?: string | null;
  enum_values?: string[] | null;
  display_name?: string | null;
  billable?: boolean;
  suggested_price_cents?: number | null;
  suggested_currency?: string | null;
  included_in_plans?: string[];
}
