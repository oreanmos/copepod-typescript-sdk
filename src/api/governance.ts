// Generated from copepod-rust-sdk src/api/governance.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/governance.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { DsarRequest, ExportJob, ListResult, RetentionPolicy } from '../models/index.js';

export class GovernanceApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List retention policies for an organization.
   */
  async listRetentionPolicies(orgId: string): Promise<ListResult<RetentionPolicy>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/retention`));
  }

  /**
   * Create a retention policy.
   */
  async createRetentionPolicy(orgId: string, body: object): Promise<RetentionPolicy> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/retention`, body);
  }

  /**
   * Update a retention policy.
   */
  async updateRetentionPolicy(orgId: string, policyId: string, body: object): Promise<RetentionPolicy> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/retention/${seg('policy_id', policyId)}`, body);
  }

  /**
   * Delete a retention policy.
   */
  async deleteRetentionPolicy(orgId: string, policyId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/retention/${seg('policy_id', policyId)}`);
  }

  /**
   * List data export jobs.
   */
  async listExports(orgId: string): Promise<ListResult<ExportJob>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/exports`));
  }

  /**
   * Create a data export job.
   */
  async createExport(orgId: string, body: object): Promise<ExportJob> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/exports`, body);
  }

  /**
   * Get the status of a data export job.
   */
  async getExport(orgId: string, exportId: string): Promise<ExportJob> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/exports/${seg('export_id', exportId)}`);
  }

  /**
   * List DSAR requests.
   */
  async listDsarRequests(orgId: string): Promise<ListResult<DsarRequest>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/dsar`));
  }

  /**
   * Create a DSAR request.
   */
  async createDsarRequest(orgId: string, body: object): Promise<DsarRequest> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/dsar`, body);
  }

  /**
   * Get the status of a DSAR request.
   */
  async getDsarRequest(orgId: string, requestId: string): Promise<DsarRequest> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/dsar/${seg('request_id', requestId)}`);
  }
}
