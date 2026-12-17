// Generated from copepod-rust-sdk src/api/content_members.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/content_members.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { contentAuth, contentBase, contentEntryPath, hasDashboardSession } from '../core/content.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { looksLikeEmailAddress } from '../core/validate.js';
import type { ContentApp, ContentEntry, ContentInvite, ContentInviteAccepted, ContentMember, ContentMemberList, ContentMemberRole, ItemsResponse } from '../models/index.js';

const ROLES = ['writer', 'publisher'];

function memberRole(role: string): ContentMemberRole {
  if (!ROLES.includes(role)) throw CopepodError.invalidArgument('role must be writer or publisher');
  return role as ContentMemberRole;
}

function wholeRev(rev: number): number {
  if (!Number.isSafeInteger(rev)) throw CopepodError.invalidArgument('rev must be a whole number');
  return rev;
}

/** The two calls of the invited person need the dashboard session: a key or an app user will not do. */
async function needDashboardSession(c: CopepodCore): Promise<void> {
  if (!(await hasDashboardSession(c))) throw CopepodError.auth('Sign in to the dashboard to use content as a writer.');
}

export class ContentMembersApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List the people who write for an app and the invitations still waiting
   * (`GET …/content/members`, `content:manage`).
   */
  async listContentMembers(orgId: string, appId: string): Promise<ContentMemberList> {
    const path = `${contentBase(orgId, appId)}/members`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }

  /**
   * Invite a person by email (`POST …/content/members/invites`, `content:manage`).
   *
   * The invitation mails a link that works for 7 days; the answer never holds the token. The
   * person needs a Copepod account with that email. Errors: 409 `content_member_exists`.
   */
  async inviteContentMember(orgId: string, appId: string, email: string, role: ContentMemberRole): Promise<ContentInvite> {
    const path = `${contentBase(orgId, appId)}/members/invites`;
    if (!looksLikeEmailAddress(email)) throw CopepodError.invalidArgument('email must be an email address');
    const json = { email, role: memberRole(role) };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Cancel an invitation that has not been accepted
   * (`DELETE …/content/members/invites/{id}`, `content:manage`).
   */
  async revokeContentInvite(orgId: string, appId: string, inviteId: string): Promise<void> {
    const path = `${contentBase(orgId, appId)}/members/invites/${seg('invite_id', inviteId)}`;
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }

  /**
   * Make a person a writer or a publisher
   * (`PATCH …/content/members/{user_id}`, `content:manage`).
   */
  async setContentMemberRole(orgId: string, appId: string, userId: string, role: ContentMemberRole): Promise<ContentMember> {
    const path = `${contentBase(orgId, appId)}/members/${seg('user_id', userId)}`;
    const json = { role: memberRole(role) };
    return this.c.json({ method: 'PATCH', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Take a person's access to the app's content away at once
   * (`DELETE …/content/members/{user_id}`, `content:manage`).
   */
  async removeContentMember(orgId: string, appId: string, userId: string): Promise<void> {
    const path = `${contentBase(orgId, appId)}/members/${seg('user_id', userId)}`;
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }

  /**
   * Accept an invitation with the token from the email
   * (`POST /api/platform/content-invites/{token}/accept`).
   *
   * Needs the dashboard sign-in of the invited email address; an API key or an app user will
   * not do (`CopepodError::Auth`, nothing sent). Errors: 400 `content_invite_invalid`
   * (unknown, used, cancelled or expired), 403 `content_invite_wrong_account`.
   */
  async acceptContentInvite(token: string): Promise<ContentInviteAccepted> {
    const path = `api/platform/content-invites/${seg('token', token)}/accept`;
    await needDashboardSession(this.c);
    return this.c.json({ method: 'POST', path, auth: 'bearer' });
  }

  /**
   * The apps whose content the signed-in person writes for
   * (`GET /api/platform/me/content-apps`). Needs a dashboard sign-in.
   */
  async myContentApps(): Promise<ItemsResponse<ContentApp>> {
    await needDashboardSession(this.c);
    return this.c.json({ method: 'GET', path: 'api/platform/me/content-apps', auth: 'bearer' });
  }

  /**
   * Send a draft in for review (`POST …/content/entries/{id}/submit`, `content:write`).
   *
   * `rev` is the revision you read; `note` tells the publisher something (may be empty).
   * Errors: 409 `content_revision_conflict` or `content_nothing_to_publish`.
   */
  async submitContentEntry(orgId: string, appId: string, entryId: string, rev: number, note: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/submit`;
    const json = { rev: wholeRev(rev), note };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }

  /**
   * Send a submitted draft back to its writer with a note
   * (`POST …/content/entries/{id}/send-back`, `content:publish`).
   *
   * Errors: 409 `content_revision_conflict` or `content_not_in_review`.
   */
  async sendBackContentEntry(orgId: string, appId: string, entryId: string, rev: number, note: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/send-back`;
    const json = { rev: wholeRev(rev), note };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
}
