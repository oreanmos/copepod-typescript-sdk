// Generated from copepod-rust-sdk src/api/roles.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/roles.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { AppRole, ListResult, RoleAssigned, UserRole } from '../models/index.js';

export class RolesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List roles for an app.
   */
  async listRoles(orgId: string, appId: string): Promise<ListResult<AppRole>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/roles`));
  }

  /**
   * Create a new role for an app.
   */
  async createRole(orgId: string, appId: string, body: object): Promise<AppRole> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/roles`, body);
  }

  /**
   * Update a role.
   */
  async updateRole(orgId: string, appId: string, roleId: string, body: object): Promise<AppRole> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/roles/${seg('role_id', roleId)}`, body);
  }

  /**
   * Delete a role.
   */
  async deleteRole(orgId: string, appId: string, roleId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/roles/${seg('role_id', roleId)}`);
  }

  /**
   * List roles assigned to a user.
   */
  async listUserRoles(orgId: string, appId: string, userId: string): Promise<ListResult<UserRole>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/users/${seg('user_id', userId)}/roles`));
  }

  /**
   * Assign a role to a user; the body is `{ "role_id": ... }`.
   */
  async assignRole(orgId: string, appId: string, userId: string, body: object): Promise<RoleAssigned> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/users/${seg('user_id', userId)}/roles`, body);
  }

  /**
   * Revoke a role from a user.
   */
  async revokeRole(orgId: string, appId: string, userId: string, roleId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/users/${seg('user_id', userId)}/roles/${seg('role_id', roleId)}`);
  }
}
