// Generated from copepod-rust-sdk src/api/orgs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/orgs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, Org, OrgMember } from '../models/index.js';

export class OrgsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all organizations.
   */
  async listOrgs(): Promise<ListResult<Org>> {
    return pageOf(await this.c.get('api/platform/orgs'));
  }

  /**
   * Get an organization by ID.
   */
  async getOrg(id: string): Promise<Org> {
    return this.c.get(`api/platform/orgs/${seg('id', id)}`);
  }

  /**
   * Create a new organization.
   */
  async createOrg(body: object): Promise<Org> {
    return this.c.post('api/platform/orgs', body);
  }

  /**
   * Update an organization.
   */
  async updateOrg(id: string, body: object): Promise<Org> {
    return this.c.patch(`api/platform/orgs/${seg('id', id)}`, body);
  }

  /**
   * Delete an organization.
   */
  async deleteOrg(id: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('id', id)}`);
  }

  /**
   * List members of an organization.
   */
  async listOrgMembers(orgId: string): Promise<ListResult<OrgMember>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/members`));
  }

  /**
   * Add a member to an organization.
   */
  async addOrgMember(orgId: string, body: object): Promise<OrgMember> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/members`, body);
  }

  /**
   * Update an organization member's role.
   */
  async updateOrgMember(orgId: string, userId: string, body: object): Promise<OrgMember> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/members/${seg('user_id', userId)}`, body);
  }

  /**
   * Remove a member from an organization.
   */
  async removeOrgMember(orgId: string, userId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/members/${seg('user_id', userId)}`);
  }
}
