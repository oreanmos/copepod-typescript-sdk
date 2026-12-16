// @append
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
