// Generated from copepod-rust-sdk src/api/org_invites.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/org_invites.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, OrgInvite } from '../models/index.js';

export class OrgInvitesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List pending invites for an organization.
   */
  async listInvites(orgId: string): Promise<ListResult<OrgInvite>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/invites`));
  }

  /**
   * Create a new invite.
   */
  async createInvite(orgId: string, body: object): Promise<OrgInvite> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/invites`, body);
  }

  /**
   * Resend an invite.
   */
  async resendInvite(orgId: string, inviteId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/invites/${seg('invite_id', inviteId)}/resend`, {  });
  }

  /**
   * Revoke an invite.
   */
  async revokeInvite(orgId: string, inviteId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/invites/${seg('invite_id', inviteId)}/revoke`, {  });
  }

  /**
   * Accept an invite using the invite token.
   */
  async acceptInvite(inviteToken: string): Promise<JsonValue> {
    return this.c.post(`api/platform/invites/${seg('invite_token', inviteToken)}/accept`, {  });
  }
}
