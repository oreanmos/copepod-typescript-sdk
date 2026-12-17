// The people of an app's content in `FakeContent`: writers and publishers, their
// invitations, and the two routes of the invited person (copepod T70, reference §11).
// Keys manage people here; the fake has no way to be a writer itself.
import { empty, Fail, json, type FakeRow } from './fake-http.js';

export type FakeContentRole = 'writer' | 'publisher';

export interface FakeContentMember {
  user_id: string;
  email: string;
  name: string;
  role: FakeContentRole;
}

interface Invite {
  id: string;
  token: string;
  email: string;
  role: FakeContentRole;
  expires: string;
  used: boolean;
}

const ROLES = ['writer', 'publisher'];
const WEEK_MS = 7 * 24 * 3600_000;

export class FakeContentPeople {
  private readonly members = new Map<string, FakeContentMember & { since: string }>();
  private readonly invites = new Map<string, Invite>();
  private counter = 0;

  constructor(
    private readonly now: () => number,
    private readonly orgId: string,
    private readonly appId: string,
  ) {}

  // --- for tests ----------------------------------------------------------------

  /** Make a person a member, without an invitation. */
  addMember(member: FakeContentMember): void {
    this.members.set(member.user_id, { ...member, since: this.stamp() });
  }

  /** The members, oldest first. */
  list(): FakeContentMember[] {
    return [...this.members.values()].map(({ since: _since, ...m }) => m);
  }

  /** The token the invitation's email would carry. */
  tokenOf(inviteId: string): string {
    const invite = this.invites.get(inviteId);
    if (!invite) throw new Error(`no invitation ${inviteId}`);
    return invite.token;
  }

  // --- routes of an app ------------------------------------------------------------

  /** `rest` is the path after `…/content/members`. */
  async route(request: Request, rest: string[], body: () => Promise<FakeRow>): Promise<Response> {
    const [a, b] = rest;
    const m = request.method;
    if (m === 'GET' && a === undefined) return json(200, this.view());
    if (m === 'POST' && a === 'invites' && b === undefined) return this.invite(await body());
    if (m === 'DELETE' && a === 'invites' && b !== undefined) {
      if (!this.invites.delete(b)) throw new Fail(404, 'there is no such invitation');
      return empty(204);
    }
    if (a !== undefined && a !== 'invites' && b === undefined) {
      const member = this.members.get(a);
      if (!member) throw new Fail(404, 'this person is not a member');
      if (m === 'PATCH') {
        member.role = this.role((await body()).role);
        return json(200, this.memberView(member));
      }
      if (m === 'DELETE') {
        this.members.delete(a);
        return empty(204);
      }
    }
    return empty(404);
  }

  private view(): FakeRow {
    return {
      items: [...this.members.values()].map((m) => this.memberView(m)),
      invites: [...this.invites.values()].filter((i) => this.pending(i)).map((i) => this.inviteView(i)),
    };
  }

  private memberView(m: FakeContentMember & { since: string }): FakeRow {
    return { user_id: m.user_id, email: m.email, name: m.name, role: m.role, since: m.since };
  }

  private inviteView(i: Invite): FakeRow {
    return { id: i.id, email: i.email, role: i.role, expires: i.expires };
  }

  private pending(i: Invite): boolean {
    return !i.used && Date.parse(i.expires) > this.now();
  }

  private role(value: unknown): FakeContentRole {
    if (typeof value !== 'string' || !ROLES.includes(value)) throw new Fail(400, 'role must be writer or publisher');
    return value as FakeContentRole;
  }

  private invite(body: FakeRow): Response {
    const email = String(body.email ?? '').trim().toLowerCase();
    const role = this.role(body.role);
    if (!email.includes('@')) throw new Fail(400, 'email must be an email address');
    if ([...this.members.values()].some((m) => m.email.toLowerCase() === email)) {
      throw new Fail(409, 'This person already writes for this app.', 'content_member_exists', { details: { email } });
    }
    const n = ++this.counter;
    const expires = `${new Date(this.now() + WEEK_MS).toISOString().slice(0, 19)}Z`;
    const invite: Invite = { id: `inv_${n}`, token: `tok_${n}_${this.orgId}_${this.appId}`, email, role, expires, used: false };
    this.invites.set(invite.id, invite);
    return json(201, this.inviteView(invite));
  }

  // --- routes of the invited person --------------------------------------------------

  /** `POST /api/platform/content-invites/{token}/accept` for the signed-in account. */
  accept(token: string, user: { id: string; email: string; name: string }): Response {
    const invite = [...this.invites.values()].find((i) => i.token === token);
    if (!invite || !this.pending(invite)) {
      throw new Fail(400, 'This invitation has expired or was cancelled.', 'content_invite_invalid');
    }
    if (invite.email !== user.email.trim().toLowerCase()) {
      throw new Fail(403, 'This invitation is for another email address.', 'content_invite_wrong_account');
    }
    invite.used = true;
    this.addMember({ user_id: user.id, email: user.email, name: user.name, role: invite.role });
    return json(200, { org_id: this.orgId, app_id: this.appId, role: invite.role });
  }

  /** `GET /api/platform/me/content-apps`. */
  appsOf(userId: string): Response {
    const member = this.members.get(userId);
    const items = member
      ? [{ org_id: this.orgId, org_name: this.orgId, app_id: this.appId, app_name: this.appId, role: member.role }]
      : [];
    return json(200, { items });
  }

  private stamp(): string {
    return `${new Date(this.now()).toISOString().slice(0, 19)}Z`;
  }
}
