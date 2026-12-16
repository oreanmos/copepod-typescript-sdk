// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Launchpad publication state.
 */
export type LaunchpadStatus =
  | "draft" | "published";

/**
 * A reusable launch workflow definition scoped to an organization.
 */
export interface Launchpad {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  description: string;
  status: LaunchpadStatus;
  version: number;
  draft_definition: LaunchpadDefinition;
  published_definition?: LaunchpadDefinition | null;
  published_at?: string | null;
  created: string;
  updated: string;
}

/**
 * Request body for creating a launchpad.
 */
export interface LaunchpadCreate {
  name: string;
  slug: string;
  description?: string;
  definition: LaunchpadDefinition;
}

/**
 * Request body for updating a launchpad.
 */
export interface LaunchpadUpdate {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  definition?: LaunchpadDefinition | null;
}

/**
 * Full launchpad definition that drives the generated launch form.
 */
export interface LaunchpadDefinition {
  headline?: string;
  launch_button_label?: string;
  create_app?: boolean;
  app_defaults?: LaunchpadAppDefaults;
  deployment_defaults?: LaunchpadDeploymentDefaults;
  source_defaults?: LaunchpadSourceDefaults;
  domain_defaults?: LaunchpadDomainDefaults | null;
  static_env?: LaunchpadStaticEnvVar[];
  fields?: LaunchpadField[];
  hook_kind?: LaunchpadHookKind | null;
}

export interface LaunchpadAppDefaults {
  name?: string;
  slug?: string;
  shard_mode?: string;
}

export interface LaunchpadDeploymentDefaults {
  name?: string;
  slug?: string;
  port?: number;
  replicas?: number;
  placement_preset?: string;
  min_distinct_nodes?: number;
  node_selector?: string;
}

export interface LaunchpadSourceDefaults {
  mode?: LaunchpadSourceMode;
  image?: string;
  tag?: string;
  git_provider?: string;
  git_repo_url?: string;
  git_branch?: string;
  git_auth_method?: string;
  auto_deploy?: boolean;
}

export type LaunchpadSourceMode =
  | "image" | "git";

export interface LaunchpadDomainDefaults {
  host?: string;
  path?: string;
}

export interface LaunchpadStaticEnvVar {
  key: string;
  value: string;
  is_secret?: boolean;
}

export interface LaunchpadField {
  key: string;
  label: string;
  help_text?: string;
  required?: boolean;
  default_value?: string;
  field_type?: LaunchpadFieldType;
  options?: LaunchpadFieldOption[];
  binding: LaunchpadFieldBinding;
}

export interface LaunchpadFieldOption {
  value: string;
  label: string;
}

export type LaunchpadFieldType =
  | "text" | "secret" | "number" | "boolean" | "select";

export type LaunchpadFieldBinding =
  | { kind: "app_name" }
  | { kind: "app_slug" }
  | { kind: "app_shard_mode" }
  | { kind: "deployment_name" }
  | { kind: "deployment_slug" }
  | { kind: "deployment_port" }
  | { kind: "deployment_replicas" }
  | { kind: "deployment_placement_preset" }
  | { kind: "deployment_min_distinct_nodes" }
  | { kind: "deployment_node_selector" }
  | { kind: "source_mode" }
  | { kind: "deployment_image" }
  | { kind: "deployment_tag" }
  | { kind: "git_provider" }
  | { kind: "git_repo_url" }
  | { kind: "git_branch" }
  | { kind: "git_auth_method" }
  | { kind: "git_credentials" }
  | { kind: "domain_host" }
  | { kind: "domain_path" }
  | { kind: "env_var"; key: string; secret: boolean }
  | { kind: "platform_setting"; key: string };

export type LaunchpadHookKind =
  | "oikonotes";

/**
 * Request body for launchpad launch and source detection.
 */
export interface LaunchpadLaunchRequest {
  values?: Record<string, string>;
}

/**
 * Response body from starting a launchpad-driven deployment.
 */
export interface LaunchpadLaunchResponse {
  launchpad_id: string;
  launchpad_version: number;
  deployment_id: string;
  app_id?: string | null;
  log_id?: string | null;
  summary: string;
}
