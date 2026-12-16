// @method deploy
  async deploy(orgId: string, deployId: string): Promise<void> {
    await this.deployQueued(orgId, deployId);
  }
// @method deployWithOptions
  async deployWithOptions(orgId: string, deployId: string, options: DeployOptions): Promise<DeploymentQueueAck> {
    const body: JsonObject = { mode: options.mode ?? 'force' };
    if (options.allow_outage) body.allow_outage = true;
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/deploy`, body);
  }
// @method deployIfImageChanged
  async deployIfImageChanged(orgId: string, deployId: string): Promise<void> {
    await this.deployIfImageChangedQueued(orgId, deployId);
  }
// @method stopDeployment
  async stopDeployment(orgId: string, deployId: string): Promise<void> {
    await this.stopDeploymentQueued(orgId, deployId);
  }
// @method startDeployment
  async startDeployment(orgId: string, deployId: string): Promise<void> {
    await this.startDeploymentQueued(orgId, deployId);
  }
// @method setDeploymentEnv
  async setDeploymentEnv(orgId: string, deployId: string, body: EnvVarBulkSet): Promise<DeploymentEnvVar[]> {
    for (const v of body.vars) {
      if ((v.value == null) === (v.from_api_key == null)) {
        throw CopepodError.invalidArgument(`env var '${v.key}': provide exactly one of value or from_api_key`);
      }
    }
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/env`, body);
  }
// @method getDeploymentLogs
  async getDeploymentLogs(orgId: string, deployId: string, tail?: number | null): Promise<DeploymentLogs> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/deployments/${seg('deploy_id', deployId)}/logs?tail=${tail ?? 200}`);
  }
// @extra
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
