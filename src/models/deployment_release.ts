// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Where a deployment's latest release attempt stands.
 *
 * Phases the SDK does not know deserialise to `ReleasePhase::Unknown` so a
 * newer server never breaks an older client.
 */
export type ReleasePhase =
  | "idle" | "building" | "rolling_out" | "succeeded" | "failed" | "blocked_no_capacity" | (string & {});

/**
 * The release serving traffic now.
 */
export interface ReleaseServing {
  image?: string | null;
  log_id?: string | null;
  deployed_at?: string | null;
  /**
   * `None` when the cluster status was unreadable.
   */
  ready?: number | null;
  /**
   * `None` when the cluster status was unreadable.
   */
  desired?: number | null;
}

/**
 * The release the latest (or active) deploy action delivers.
 */
export interface ReleaseTarget {
  log_id: string;
  /**
   * `deploy`, `redeploy`, `start`, `stop` or `rollback`.
   */
  action: string;
  requested_image?: string | null;
  resolved_image?: string | null;
  /**
   * `surge`, `no_surge`, `outage` or `recreate`, once planned.
   */
  plan?: string | null;
  triggered_by?: string | null;
}

/**
 * One step of a deploy action.
 */
export interface ReleaseStep {
  name: string;
  /**
   * `pending`, `running`, `success`, `failed` or `skipped`.
   */
  status: string;
  message?: string;
  started?: string | null;
  finished?: string | null;
}

/**
 * Rollout counters of the target revision plus its steps.
 */
export interface ReleaseProgress {
  updated: number;
  updated_ready: number;
  desired: number;
  previous_serving: number;
  current_step?: string | null;
  steps?: ReleaseStep[];
}

/**
 * How the latest finished attempt ended.
 */
export interface ReleaseOutcome {
  /**
   * `success`, `failed` or `blocked`.
   */
  status: string;
  /**
   * Machine-readable reason such as `crash_loop` or `image_pull`.
   */
  code?: string | null;
  message: string;
}

/**
 * The release payload.
 */
export interface DeploymentRelease {
  phase: ReleasePhase;
  /**
   * Opaque change token; compare for equality only.
   */
  version: number;
  configured_image: string;
  /**
   * `false` when the cluster status could not be read; only the deploy-log
   * fields are then meaningful.
   */
  runtime_available?: boolean;
  serving?: ReleaseServing | null;
  target?: ReleaseTarget | null;
  progress?: ReleaseProgress | null;
  started_at?: string | null;
  finished_at?: string | null;
  outcome?: ReleaseOutcome | null;
}

/**
 * Rollout evaluation of the target revision, as published by the operator.
 */
export interface RolloutStatus {
  complete?: boolean;
  reason?: string | null;
  since?: string | null;
  message?: string | null;
  desired?: number;
  updated?: number;
  updated_ready?: number;
  total?: number;
  target_pod_template_hash?: string | null;
  target_digest?: string | null;
  failing_pod?: string | null;
  progress_deadline_seconds?: number | null;
}

/**
 * Options for `crate::CopepodClient::deploy_with_options`.
 */
export interface DeployOptions {
  /**
   * Deploy mode; `None` sends `force`. The other server value is
   * `if_image_changed`.
   */
  mode?: string | null;
  /**
   * Accept a short outage when a single replica has no room to roll.
   */
  allow_outage: boolean;
}

/**
 * Details of a `409 rollout_needs_outage` / `rollout_needs_capacity` error.
 */
export interface RolloutCapacityDetails {
  serving_image?: string | null;
  needed?: ResourceAmount | null;
  best_free?: ResourceAmount | null;
  eligible_nodes?: number;
  outage_available?: boolean;
  startup_probe_seconds?: number | null;
}

/**
 * CPU and memory amounts.
 */
export interface ResourceAmount {
  cpu_millicores: number;
  memory_mib: number;
}
