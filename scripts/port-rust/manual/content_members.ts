// @imports
import { contentAuth, contentBase, contentEntryPath, hasDashboardSession } from '../core/content.js';
// @top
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
// @method listContentMembers
  async listContentMembers(orgId: string, appId: string): Promise<ContentMemberList> {
    const path = `${contentBase(orgId, appId)}/members`;
    return this.c.json({ method: 'GET', path, auth: await contentAuth(this.c) });
  }
// @method inviteContentMember
  async inviteContentMember(orgId: string, appId: string, email: string, role: ContentMemberRole): Promise<ContentInvite> {
    const path = `${contentBase(orgId, appId)}/members/invites`;
    if (!looksLikeEmailAddress(email)) throw CopepodError.invalidArgument('email must be an email address');
    const json = { email, role: memberRole(role) };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
// @method revokeContentInvite
  async revokeContentInvite(orgId: string, appId: string, inviteId: string): Promise<void> {
    const path = `${contentBase(orgId, appId)}/members/invites/${seg('invite_id', inviteId)}`;
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }
// @method setContentMemberRole
  async setContentMemberRole(orgId: string, appId: string, userId: string, role: ContentMemberRole): Promise<ContentMember> {
    const path = `${contentBase(orgId, appId)}/members/${seg('user_id', userId)}`;
    const json = { role: memberRole(role) };
    return this.c.json({ method: 'PATCH', path, json, auth: await contentAuth(this.c) });
  }
// @method removeContentMember
  async removeContentMember(orgId: string, appId: string, userId: string): Promise<void> {
    const path = `${contentBase(orgId, appId)}/members/${seg('user_id', userId)}`;
    return this.c.empty({ method: 'DELETE', path, auth: await contentAuth(this.c) });
  }
// @method acceptContentInvite
  async acceptContentInvite(token: string): Promise<ContentInviteAccepted> {
    const path = `api/platform/content-invites/${seg('token', token)}/accept`;
    await needDashboardSession(this.c);
    return this.c.json({ method: 'POST', path, auth: 'bearer' });
  }
// @method myContentApps
  async myContentApps(): Promise<ItemsResponse<ContentApp>> {
    await needDashboardSession(this.c);
    return this.c.json({ method: 'GET', path: 'api/platform/me/content-apps', auth: 'bearer' });
  }
// @method submitContentEntry
  async submitContentEntry(orgId: string, appId: string, entryId: string, rev: number, note: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/submit`;
    const json = { rev: wholeRev(rev), note };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
// @method sendBackContentEntry
  async sendBackContentEntry(orgId: string, appId: string, entryId: string, rev: number, note: string): Promise<ContentEntry> {
    const path = `${contentEntryPath(orgId, appId, entryId)}/send-back`;
    const json = { rev: wholeRev(rev), note };
    return this.c.json({ method: 'POST', path, json, auth: await contentAuth(this.c) });
  }
