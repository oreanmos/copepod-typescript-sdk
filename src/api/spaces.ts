// Generated from copepod-rust-sdk src/api/spaces.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/spaces.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonObject } from '../core/json.js';
import { seg } from '../core/path.js';
import { base } from '../core/routes.js';
import { validateId } from '../core/validate.js';
import type { ItemsResponse, Space, SpaceCreate, SpaceInvite, SpaceInviteCreate, SpaceInvitePreview, SpaceMember, SpaceRole, SpaceView, SpaceVisitor, SpaceWithRole } from '../models/index.js';

const SPACE_ROLES = ['owner', 'editor', 'viewer', 'contributor', 'moderator'] as const;

export class SpacesApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Create a Space; the caller becomes its owner (`POST spaces`).
   *
   * The kind is `private` or `commons`. Errors: 400 for an invalid name,
   * 429 `space_rate_limited` (daily creation limits), 503
   * `spaces_upgrading` during a rolling upgrade.
   */
  async createSpace(orgId: string, appId: string, body: SpaceCreate): Promise<Space> {
    if (body.name.trim() === '') throw CopepodError.invalidArgument('space name must not be empty');
    if (body.kind !== 'private' && body.kind !== 'commons') throw CopepodError.invalidArgument('space kind must be private or commons');
    return this.c.post(`${base(orgId, appId)}/spaces`, body);
  }

  /**
   * List the caller's live Spaces with the caller's role in each.
   */
  async listSpaces(orgId: string, appId: string): Promise<SpaceWithRole[]> {
    const list = await this.c.get<ItemsResponse<SpaceWithRole>>(`${base(orgId, appId)}/spaces`);
    return list.items;
  }

  /**
   * Fetch one Space with the caller's role. 404 `space_not_found` for a
   * non-member.
   */
  async getSpace(orgId: string, appId: string, spaceId: string): Promise<SpaceWithRole> {
    validateId('space_id', spaceId);
    return this.c.get(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`);
  }

  /**
   * Fetch one Space as either a member or, for a commons the caller has
   * not joined, a visitor.
   *
   * A signed-in non-member of a commons gets only `{id, name, kind}`
   * (`SpaceView::Visitor`); `get_space` fails to
   * decode that shape. A private Space stays 404 `space_not_found`.
   */
  async getSpaceView(orgId: string, appId: string, spaceId: string): Promise<SpaceView> {
    validateId('space_id', spaceId);
    const value = await this.c.get<JsonObject>(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`);
    return value.role != null
      ? { kind: 'member', space: value as unknown as SpaceWithRole }
      : { kind: 'visitor', space: value as unknown as SpaceVisitor };
  }

  /**
   * Rename a Space (owner only).
   */
  async renameSpace(orgId: string, appId: string, spaceId: string, name: string): Promise<Space> {
    validateId('space_id', spaceId);
    if (name.trim() === '') throw CopepodError.invalidArgument('space name must not be empty');
    return this.c.patch(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`, { name });
  }

  /**
   * Delete a Space (owner only). It stops resolving at once.
   */
  async deleteSpace(orgId: string, appId: string, spaceId: string): Promise<void> {
    validateId('space_id', spaceId);
    return this.c.delete(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`);
  }

  /**
   * List the members of a Space (any member).
   */
  async listSpaceMembers(orgId: string, appId: string, spaceId: string): Promise<SpaceMember[]> {
    validateId('space_id', spaceId);
    const list = await this.c.get<ItemsResponse<SpaceMember>>(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/members`);
    return list.items;
  }

  /**
   * Change a member's role (owner only). A Space always keeps one owner:
   * 409 `last_owner`.
   */
  async setSpaceMemberRole(orgId: string, appId: string, spaceId: string, userId: string, role: SpaceRole): Promise<SpaceMember> {
    validateId('space_id', spaceId);
    validateId('user_id', userId);
    return this.c.patch(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/members/${seg('user_id', userId)}`, { role: role });
  }

  /**
   * Remove a member (owner), or leave a Space by passing the caller's own
   * user id. 409 `last_owner` for the last owner.
   */
  async removeSpaceMember(orgId: string, appId: string, spaceId: string, userId: string): Promise<void> {
    validateId('space_id', spaceId);
    validateId('user_id', userId);
    return this.c.delete(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/members/${seg('user_id', userId)}`);
  }

  /**
   * Invite an email address to a Space (owner only, verified email).
   *
   * The role must be one the server knows; which roles a Space kind
   * accepts (e.g. `contributor` or `moderator` in a commons) is the
   * server's call and answers 400 otherwise. The token is only in the
   * email. Errors: 403 `email_not_verified`, 429 `invite_rate_limited`,
   * 503 when the platform cannot send email.
   */
  async createSpaceInvite(orgId: string, appId: string, spaceId: string, body: SpaceInviteCreate): Promise<SpaceInvite> {
    validateId('space_id', spaceId);
    if (body.email.trim() === '') throw CopepodError.invalidArgument('invite email must not be empty');
    if (!(SPACE_ROLES as readonly string[]).includes(body.role)) throw CopepodError.invalidArgument('invite role must be a known role');
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/invites`, body);
  }

  /**
   * List the pending, unexpired invites of a Space (owner only).
   */
  async listSpaceInvites(orgId: string, appId: string, spaceId: string): Promise<SpaceInvite[]> {
    validateId('space_id', spaceId);
    const list = await this.c.get<ItemsResponse<SpaceInvite>>(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/invites`);
    return list.items;
  }

  /**
   * Revoke a pending invite (owner only).
   */
  async revokeSpaceInvite(orgId: string, appId: string, spaceId: string, inviteId: string): Promise<void> {
    validateId('space_id', spaceId);
    validateId('invite_id', inviteId);
    return this.c.delete(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/invites/${seg('invite_id', inviteId)}`);
  }

  /**
   * Accept an invite with the emailed token. The signed-in user's
   * verified email must match the invite. Returns the Space with the
   * caller's role. Errors: 403 `email_not_verified` /
   * `invite_email_mismatch`, 410 `invite_expired`, 404 `invite_not_found`,
   * 409 `already_member`.
   */
  async acceptSpaceInvite(orgId: string, appId: string, token: string): Promise<SpaceWithRole> {
    if (token.trim() === '') throw CopepodError.invalidArgument('invite token must not be empty');
    return this.c.post(`${base(orgId, appId)}/space-invites/accept`, { token });
  }

  /**
   * Look up an invite from its token without signing in (sends no
   * credentials): `POST space-invites/preview {"token"}`. Errors: 404
   * `invite_not_found`, 429 `link_rate_limited`, 503 when the server's
   * throttle is unavailable.
   */
  async previewSpaceInvite(orgId: string, appId: string, token: string): Promise<SpaceInvitePreview> {
    if (token.trim() === '') throw CopepodError.invalidArgument('invite token must not be empty');
    return this.c.postPublic(`${base(orgId, appId)}/space-invites/preview`, { token });
  }
}
