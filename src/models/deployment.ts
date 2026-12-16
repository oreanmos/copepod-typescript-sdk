// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { DeploymentRelease, RolloutStatus } from './deployment_release.js';

/**
 * A deployed application (container workload managed by the PaaS layer).
 */
export interface Deployment {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  image: string;
  tag: string;
  replicas: number;
  cpu_request: string;
  cpu_limit: string;
  memory_request: string;
  memory_limit: string;
  port: number;
  health_check_path: string;
  status: DeploymentStatus;
  last_deployed_at?: string | null;
  current_image?: string | null;
  namespace: string;
  webhook_token?: string | null;
  webhook_enabled?: boolean | null;
  created: string;
  updated: string;
  /**
   * The effective default host: the `deployment_host_settings` row when
   * present, otherwise whether the deployment has no custom domain rows.
   * A custom domain taking over the default host makes this differ from
   * the last requested value. `false` on servers without the field.
   */
  default_host?: boolean;
}

/**
 * Status of a deployed application.
 */
export type DeploymentStatus =
  | "pending" | "deploying" | "running" | "stopped" | "failed";

/**
 * Request body to create a deployment.
 */
export interface DeploymentCreate {
  name: string;
  slug: string;
  image: string;
  tag?: string | null;
  replicas?: number | null;
  port?: number | null;
  cpu_request?: string | null;
  cpu_limit?: string | null;
  memory_request?: string | null;
  memory_limit?: string | null;
  health_check_path?: string | null;
  namespace?: string | null;
}

/**
 * Request body to update a deployment. Every field is optional and an unset
 * field is never sent, so the server keeps its stored value.
 */
export interface DeploymentUpdate {
  name?: string | null;
  image?: string | null;
  tag?: string | null;
  replicas?: number | null;
  port?: number | null;
  cpu_request?: string | null;
  cpu_limit?: string | null;
  memory_request?: string | null;
  memory_limit?: string | null;
  health_check_path?: string | null;
  /**
   * Ask for this deployment to be the default host; the server answers with
   * the effective flag, which may differ when a custom domain takes over.
   */
  default_host?: boolean | null;
}

/**
 * An environment variable attached to a deployment, as the server lists it.
 * `value` is the stored value, masked (`********`) when `is_secret`.
 */
export interface DeploymentEnvVar {
  id: string;
  app_id: string;
  key: string;
  value: string;
  is_secret: boolean;
  /**
   * Environment scope: "all" (default), "production", or "preview".
   */
  scope?: string;
  created: string;
  /**
   * The API key this var is bound to, when it is bound (`from_api_key`).
   */
  from_api_key?: string | null;
  /**
   * On the PUT answer only: the binding rotated the key server-side, so the
   * var now carries the new key's value.
   */
  rotated?: boolean | null;
}

/**
 * Input for setting an environment variable: a plain `value`, or `from_api_key`
 * to bind the var to an app API key — exactly one of the two. Unset optional
 * fields are never sent, so a bound var carries no `value` key at all.
 */
export interface EnvVarInput {
  key: string;
  value?: string | null;
  from_api_key?: string | null;
  is_secret?: boolean;
}

/**
 * Bulk env var set request.
 */
export interface EnvVarBulkSet {
  vars: EnvVarInput[];
}

/**
 * A custom domain attached to a deployment.
 */
export interface DeploymentDomain {
  id: string;
  app_id: string;
  host: string;
  path: string;
  port: number;
  https_enabled: boolean;
  cert_auto: boolean;
  created: string;
}

/**
 * Input for adding a custom domain.
 */
export interface DomainInput {
  host: string;
  path?: string | null;
  port?: number | null;
  https_enabled?: boolean | null;
  cert_auto?: boolean | null;
}

/**
 * A persistent volume attached to a deployment.
 */
export interface DeploymentVolume {
  id: string;
  app_id: string;
  mount_path: string;
  size: string;
  storage_class: string;
  created: string;
}

/**
 * Input for adding a persistent volume.
 */
export interface VolumeInput {
  mount_path: string;
  size?: string | null;
  storage_class?: string | null;
}

/**
 * A deployment history log entry.
 */
export interface DeploymentHistoryEntry {
  id: string;
  app_id: string;
  action: string;
  status: string;
  message: string;
  image?: string | null;
  tag?: string | null;
  triggered_by?: string | null;
  /**
   * The image tag the release resolved to (`None` when the log carries no
   * tag, e.g. a webhook redeploy).
   */
  image_tag?: string | null;
  /**
   * The `sha256:…` digest of the resolved image reference (`None` when the
   * release resolved without a registry answer).
   */
  image_digest?: string | null;
  created: string;
}

/**
 * Container log output from a deployment.
 */
export interface DeploymentLogs {
  lines: string[];
}

/**
 * Resource metrics for a deployment.
 */
export interface DeploymentMetrics {
  cpu_usage: string;
  memory_usage: string;
  ready_replicas: number;
  total_replicas: number;
}

/**
 * Runtime status for a deployment, sourced from the active deploy backend.
 */
export interface DeploymentRuntimeStatus {
  running: boolean;
  ready_replicas: number;
  desired_replicas: number;
  message: string;
  db_status: DeploymentStatus;
  /**
   * Ready pods of any revision. Absent on older servers.
   */
  serving_replicas?: number | null;
  /**
   * Operator's evaluation of the target revision; `None` for older
   * operators or servers.
   */
  rollout?: RolloutStatus | null;
  /**
   * The release payload, when the server includes it.
   */
  release?: DeploymentRelease | null;
}

/**
 * Result from source detection for git-backed deployments and launchpads.
 */
export interface SourceDetectionResult {
  framework?: string | null;
  port?: number | null;
  health_check_mode?: string | null;
  memory_request?: string | null;
  memory_limit?: string | null;
  suggested_env_vars?: SuggestedEnvVar[];
}

/**
 * Suggested environment variable inferred from repository contents.
 */
export interface SuggestedEnvVar {
  key: string;
  example: string;
  description: string;
}

/**
 * Webhook configuration for auto-redeploy.
 */
export interface DeploymentWebhook {
  webhook_token?: string | null;
  webhook_enabled: boolean;
  webhook_url?: string | null;
}

/**
 * Queue acknowledgement for async deployment actions.
 */
export interface DeploymentQueueAck {
  queued: boolean;
  app_id: string;
  log_id: string;
  action: string;
  status: string;
}

/**
 * Supported git providers for source deployments.
 */
export type DeploymentGitProvider =
  | "github" | "gitlab" | "bitbucket" | "gitea";

/**
 * Supported git auth methods.
 */
export type DeploymentGitAuthMethod =
  | "none" | "deploy_key" | "github_app" | "token";

/**
 * Build method for source-based deployments.
 */
export type DeploymentBuildMethod =
  | "nixpacks" | "dockerfile" | "docker_compose";

/**
 * Git source configuration linked to a deployment.
 */
export interface DeploymentGitSource {
  id: string;
  deployed_app_id: string;
  provider: DeploymentGitProvider;
  repo_url: string;
  branch: string;
  auth_method: DeploymentGitAuthMethod;
  credentials_encrypted?: string | null;
  webhook_secret?: string | null;
  github_installation_id?: number | null;
  dockerfile_path: string;
  build_context: string;
  build_method?: DeploymentBuildMethod | null;
  auto_deploy: boolean;
  created: string;
  updated: string;
}

/**
 * Input for creating a git source.
 */
export interface DeploymentGitSourceCreate {
  provider: DeploymentGitProvider;
  repo_url: string;
  branch?: string | null;
  auth_method?: DeploymentGitAuthMethod | null;
  credentials?: string | null;
  github_installation_id?: number | null;
  dockerfile_path?: string | null;
  build_context?: string | null;
  build_method?: DeploymentBuildMethod | null;
  auto_deploy?: boolean | null;
}

/**
 * Input for updating a git source.
 */
export interface DeploymentGitSourceUpdate {
  repo_url?: string | null;
  branch?: string | null;
  auth_method?: DeploymentGitAuthMethod | null;
  credentials?: string | null;
  github_installation_id?: number | null;
  dockerfile_path?: string | null;
  build_context?: string | null;
  build_method?: DeploymentBuildMethod | null;
  auto_deploy?: boolean | null;
}

/**
 * Response from creating a git source.
 */
export interface DeploymentGitSourceCreateResponse {
  git_source: DeploymentGitSource;
  webhook_url: string;
  webhook_secret?: string | null;
}

/**
 * Build status for source builds.
 */
export type DeploymentBuildStatus =
  | "pending" | "cloning" | "building" | "pushing" | "success" | "failed" | "cancelled";

/**
 * Build job metadata.
 */
export interface DeploymentBuildJob {
  id: string;
  deployed_app_id: string;
  git_source_id: string;
  commit_sha: string;
  commit_message: string;
  branch: string;
  status: DeploymentBuildStatus;
  build_method: string;
  image_tag: string;
  duration_ms?: number | null;
  error_message?: string | null;
  created: string;
  updated: string;
}

/**
 * Single build log line.
 */
export interface DeploymentBuildLogLine {
  line: number;
  content: string;
  stream: string;
}

/**
 * Build details including logs.
 */
export interface DeploymentBuildDetails {
  build: DeploymentBuildJob;
  logs: DeploymentBuildLogLine[];
}

/**
 * List wrapper for build jobs.
 */
export interface DeploymentBuildList {
  items: DeploymentBuildJob[];
}

/**
 * Trigger-build response.
 */
export interface DeploymentBuildTriggerResponse {
  build_id: string;
  queue: DeploymentQueueAck;
}

// Server routes the Dart SDK covers and the Rust SDK does not yet
// (copepod-api-deploy; Dart lib/src/api/deployments.dart).

/** The answer to a rollback: the previous successful release is queued again. */
export interface DeploymentRollbackAck {
  queued: boolean;
  app_id: string;
  action: string;
  /** The release (image reference) being rolled back to. */
  rollback_to?: string | null;
  /** True when the deployment's configured image and tag stay as they were. */
  config_unchanged: boolean;
  log_id: string;
}

/** One saved env change the running deployment does not have yet. */
export interface PendingEnvChange {
  key: string;
  /** `added`, `changed` or `removed`. */
  change: string;
}

/** Env changes saved but not yet applied by a deploy. Never holds values. */
export interface DeploymentEnvStatus {
  /** False until a deploy has recorded what it applied; `pending` is then empty. */
  baseline_recorded: boolean;
  applied_at?: string | null;
  pending: PendingEnvChange[];
}

/** How far a deployment can scale on this cluster. */
export interface DeploymentScaleLimits {
  /** Null when the cluster capacity could not be read. */
  max_replicas?: number | null;
  eligible_nodes?: number | null;
  /** Effective selector constraining the eligible nodes. */
  node_selector?: string | null;
  message?: string | null;
}
