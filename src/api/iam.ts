// Generated from copepod-rust-sdk src/api/iam.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/iam.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { IamRole, ListResult, PolicyBinding, ServiceAccount, ServiceAccountCreated } from '../models/index.js';

export class IamApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List IAM roles for an organization.
   */
  async listIamRoles(orgId: string): Promise<ListResult<IamRole>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/roles`));
  }

  /**
   * Create an IAM role.
   */
  async createIamRole(orgId: string, body: object): Promise<IamRole> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/roles`, body);
  }

  /**
   * Get an IAM role.
   */
  async getIamRole(orgId: string, roleId: string): Promise<IamRole> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/roles/${seg('role_id', roleId)}`);
  }

  /**
   * Update an IAM role.
   */
  async updateIamRole(orgId: string, roleId: string, body: object): Promise<IamRole> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/roles/${seg('role_id', roleId)}`, body);
  }

  /**
   * Delete an IAM role.
   */
  async deleteIamRole(orgId: string, roleId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/roles/${seg('role_id', roleId)}`);
  }

  /**
   * List policy bindings for an organization.
   */
  async listPolicyBindings(orgId: string): Promise<ListResult<PolicyBinding>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/policy-bindings`));
  }

  /**
   * Create a policy binding.
   */
  async createPolicyBinding(orgId: string, body: object): Promise<PolicyBinding> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/policy-bindings`, body);
  }

  /**
   * Delete a policy binding.
   */
  async deletePolicyBinding(orgId: string, bindingId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/policy-bindings/${seg('binding_id', bindingId)}`);
  }

  /**
   * List service accounts for an organization.
   */
  async listServiceAccounts(orgId: string): Promise<ListResult<ServiceAccount>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/service-accounts`));
  }

  /**
   * Create a service account. The answer holds its API key, which is shown only here.
   */
  async createServiceAccount(orgId: string, body: object): Promise<ServiceAccountCreated> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/service-accounts`, body);
  }

  /**
   * Delete a service account.
   */
  async deleteServiceAccount(orgId: string, saId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/service-accounts/${seg('sa_id', saId)}`);
  }
}
