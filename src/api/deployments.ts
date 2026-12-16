// Generated from copepod-rust-sdk src/api/deployments.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/deployments.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonObject } from '../core/json.js';
import { encodeSegment, seg } from '../core/path.js';
import type { DeployOptions, Deployment, DeploymentBuildDetails, DeploymentBuildJob, DeploymentBuildList, DeploymentBuildTriggerResponse, DeploymentDomain, DeploymentEnvStatus, DeploymentEnvVar, DeploymentGitSource, DeploymentGitSourceCreateResponse, DeploymentHistoryEntry, DeploymentLogs, DeploymentMetrics, DeploymentQueueAck, DeploymentRelease, DeploymentRollbackAck, DeploymentRuntimeStatus, DeploymentScaleLimits, DeploymentVolume, DeploymentWebhook, EnvVarBulkSet, SourceDetectionResult } from '../models/index.js';

export class DeploymentsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all deployments in an organization.
   */
  async listDeployments(orgId: string): Promise<Deployment[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments`);
  }

  /**
   * Get a deployment by ID.
   */
  async getDeployment(orgId: string, deployId: string): Promise<Deployment> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}`);
  }

  /**
   * Create a new deployment.
   */
  async createDeployment(orgId: string, body: object): Promise<Deployment> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments`, body);
  }

  /**
   * Update a deployment.
   */
  async updateDeployment(orgId: string, deployId: string, body: object): Promise<Deployment> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}`, body);
  }

  /**
   * Delete a deployment.
   */
  async deleteDeployment(orgId: string, deployId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}`);
  }

  /**
   * Trigger a deploy (build + rollout).
   */
  async deploy(orgId: string, deployId: string): Promise<void> {
    await this.deployQueued(orgId, deployId);
  }

  /**
   * Trigger a deploy and return queue metadata.
   */
  async deployQueued(orgId: string, deployId: string): Promise<DeploymentQueueAck> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/deploy`, { mode: 'force' });
  }

  /**
   * Trigger a deploy with explicit options.
   *
   * Sends `mode` (default `force`) and, when set, `allow_outage: true`.
   * A single replica with no room to roll is refused with `409`
   * `rollout_needs_outage` (blue-green: `rollout_needs_capacity`); inspect
   * it with `crate::CopepodError::api_code` and
   * `crate::CopepodError::rollout_capacity_details`, then repeat with
   * `allow_outage` to accept the outage. Older servers ignore the field.
   */
  async deployWithOptions(orgId: string, deployId: string, options: DeployOptions): Promise<DeploymentQueueAck> {
    const body: JsonObject = { mode: options.mode ?? 'force' };
    if (options.allow_outage) body.allow_outage = true;
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/deploy`, body);
  }

  /**
   * Fetch the side-effect-free release payload: what serves, what is
   * rolling out and how the last deploy ended. Poll every 2 s while the
   * phase is `building` or `rolling_out`, otherwise every 15 s.
   */
  async getDeploymentRelease(orgId: string, deployId: string): Promise<DeploymentRelease> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/release`);
  }

  /**
   * Resolve the configured image selector and deploy only when its digest
   * differs from the healthy running image.
   */
  async deployIfImageChanged(orgId: string, deployId: string): Promise<void> {
    await this.deployIfImageChangedQueued(orgId, deployId);
  }

  /**
   * Run an image update check and return queue metadata.
   */
  async deployIfImageChangedQueued(orgId: string, deployId: string): Promise<DeploymentQueueAck> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/deploy`, { mode: 'if_image_changed' });
  }

  /**
   * Stop a running deployment.
   */
  async stopDeployment(orgId: string, deployId: string): Promise<void> {
    await this.stopDeploymentQueued(orgId, deployId);
  }

  /**
   * Stop a deployment and return queue metadata.
   */
  async stopDeploymentQueued(orgId: string, deployId: string): Promise<DeploymentQueueAck> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/stop`, {  });
  }

  /**
   * Start a stopped deployment.
   */
  async startDeployment(orgId: string, deployId: string): Promise<void> {
    await this.startDeploymentQueued(orgId, deployId);
  }

  /**
   * Start a deployment and return queue metadata.
   */
  async startDeploymentQueued(orgId: string, deployId: string): Promise<DeploymentQueueAck> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/start`, {  });
  }

  /**
   * List environment variables for a deployment.
   */
  async listDeploymentEnv(orgId: string, deployId: string): Promise<DeploymentEnvVar[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/env`);
  }

  /**
   * Set environment variables in bulk.
   *
   * Each var carries exactly one of `value` or `from_api_key` (binding the
   * var to an app API key); a var with neither (or both) is refused with
   * `CopepodError (kind `invalid_argument`)` before any request. Binding a var to
   * an unbound key rotates that key server-side and the answer's var
   * carries `rotated: true` with the secret still masked.
   */
  async setDeploymentEnv(orgId: string, deployId: string, body: EnvVarBulkSet): Promise<DeploymentEnvVar[]> {
    for (const v of body.vars) {
      if ((v.value == null) === (v.from_api_key == null)) {
        throw CopepodError.invalidArgument(`env var '${v.key}': provide exactly one of value or from_api_key`);
      }
    }
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/env`, body);
  }

  /**
   * Delete a single environment variable by key.
   */
  async deleteDeploymentEnvVar(orgId: string, deployId: string, key: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/env/${encodeSegment('key', key)}`);
  }

  /**
   * List custom domains for a deployment.
   */
  async listDeploymentDomains(orgId: string, deployId: string): Promise<DeploymentDomain[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/domains`);
  }

  /**
   * Add a custom domain to a deployment.
   */
  async addDeploymentDomain(orgId: string, deployId: string, body: object): Promise<DeploymentDomain> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/domains`, body);
  }

  /**
   * Remove a custom domain from a deployment.
   */
  async deleteDeploymentDomain(orgId: string, deployId: string, domainId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/domains/${seg('domain_id', domainId)}`);
  }

  /**
   * List persistent volumes for a deployment.
   */
  async listDeploymentVolumes(orgId: string, deployId: string): Promise<DeploymentVolume[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/volumes`);
  }

  /**
   * Add a persistent volume to a deployment.
   */
  async addDeploymentVolume(orgId: string, deployId: string, body: object): Promise<DeploymentVolume> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/volumes`, body);
  }

  /**
   * Remove a persistent volume from a deployment.
   */
  async deleteDeploymentVolume(orgId: string, deployId: string, volumeId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/volumes/${seg('volume_id', volumeId)}`);
  }

  /**
   * List deployment history entries.
   */
  async listDeploymentHistory(orgId: string, deployId: string): Promise<DeploymentHistoryEntry[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/history`);
  }

  /**
   * Fetch recent container logs for a deployment.
   */
  async getDeploymentLogs(orgId: string, deployId: string, tail?: number | null): Promise<DeploymentLogs> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/logs?tail=${tail ?? 200}`);
  }

  /**
   * Fetch current resource metrics for a deployment.
   */
  async getDeploymentMetrics(orgId: string, deployId: string): Promise<DeploymentMetrics> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/metrics`);
  }

  /**
   * Fetch runtime status from the deployment backend/operator view.
   */
  async getDeploymentStatus(orgId: string, deployId: string): Promise<DeploymentRuntimeStatus> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/status`);
  }

  /**
   * Generate or regenerate a webhook token for auto-redeploy.
   */
  async setDeploymentWebhook(orgId: string, deployId: string): Promise<DeploymentWebhook> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/webhook`, {  });
  }

  /**
   * Disable the webhook for a deployment.
   */
  async deleteDeploymentWebhook(orgId: string, deployId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/webhook`);
  }

  /**
   * Get git source configuration for a deployment.
   */
  async getDeploymentGitSource(orgId: string, deployId: string): Promise<DeploymentGitSource> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/git`);
  }

  /**
   * Create git source configuration for a deployment.
   */
  async createDeploymentGitSource(orgId: string, deployId: string, body: object): Promise<DeploymentGitSourceCreateResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/git`, body);
  }

  /**
   * Update git source configuration for a deployment.
   */
  async updateDeploymentGitSource(orgId: string, deployId: string, body: object): Promise<DeploymentGitSource> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/git`, body);
  }

  /**
   * Delete git source configuration for a deployment.
   */
  async deleteDeploymentGitSource(orgId: string, deployId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/git`);
  }

  /**
   * List build jobs for a deployment.
   */
  async listDeploymentBuilds(orgId: string, deployId: string): Promise<DeploymentBuildJob[]> {
    const wrapper = await this.c.get<DeploymentBuildList>(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/builds`);
    return wrapper.items;
  }

  /**
   * Get a build job and its log lines.
   */
  async getDeploymentBuild(orgId: string, deployId: string, buildId: string): Promise<DeploymentBuildDetails> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/builds/${seg('build_id', buildId)}`);
  }

  /**
   * Trigger a source build and queue deployment.
   */
  async triggerDeploymentBuild(orgId: string, deployId: string): Promise<DeploymentBuildTriggerResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/builds/trigger`, {  });
  }

  /**
   * Detect runtime hints from a deployment's configured git source.
   */
  async detectDeploymentSource(orgId: string, deployId: string): Promise<SourceDetectionResult> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/detect`, {  });
  }

  /**
   * Re-apply the previous successful release without touching the configured
   * image or tag. 400 when there is nothing to roll back to. (A server route
   * the Dart SDK covers and the Rust SDK does not yet.)
   */
  async rollbackDeployment(orgId: string, deployId: string): Promise<DeploymentRollbackAck> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/rollback`, {});
  }

  /** Env changes saved but not applied by a deploy yet; org admins only. Never carries values. */
  async getDeploymentEnvStatus(orgId: string, deployId: string): Promise<DeploymentEnvStatus> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/env-status`);
  }

  /** How far the deployment can scale on this cluster. */
  async getDeploymentScaleLimits(orgId: string, deployId: string): Promise<DeploymentScaleLimits> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/scale-limits`);
  }
}
