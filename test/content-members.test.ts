// Writers and publishers: the nine calls of `client.contentMembers`, their credentials, the
// five error codes and the fake server's routes (copepod T70 and T71 step 10).
import { describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError } from '../src/index.js';
import { FakeCopepod } from '../src/testing/index.js';
import { client, json, type Seen } from './helpers.js';

const C = '/api/platform/orgs/o1/apps/a1/content';

const entry = (over: Record<string, unknown> = {}) => ({
  id: 'e1', type: 'blog', state: 'draft', slug: null, draft: { title: 'Hi' }, has_changes: true, changes: 1, path: null,
  live: null, last_version: 0, taken_down_at: null, review_state: 'submitted',
  review: { state: 'submitted', note: 'Ready for you', by_name: 'Wilma Writer', at: '2026-12-17T10:00:00Z' },
  rev: 5, schedule: null, problems: [], warnings: [], created: '2026-12-17T09:00:00Z', created_by: 'usr_1',
  updated: '2026-12-17T10:00:00Z', updated_by: 'usr_1', updated_by_name: 'Wilma Writer', ...over,
});

const member = { user_id: 'u2', email: 'wilma@fixture.copepod.test', name: 'Wilma', role: 'writer', since: '2026-12-17T09:00:00Z' };
const invite = { id: 'i1', email: 'pat@fixture.copepod.test', role: 'publisher', expires: '2026-12-24T09:00:00Z' };

const members = (c: CopepodClient) => c.contentMembers;

describe('submit_sends_rev_and_note_and_reads_the_review', () => {
  it('sends rev and note with the key and reads the review', async () => {
    const { c, seen } = client(() => json(200, entry()), { apiKey: 'test-key' });
    const sent = await members(c).submitContentEntry('o1', 'a1', 'e1', 4, 'Ready for you');
    expect(seen[0]!.method).toBe('POST');
    expect(seen[0]!.url.pathname).toBe(`${C}/entries/e1/submit`);
    expect(JSON.parse(seen[0]!.body!)).toEqual({ rev: 4, note: 'Ready for you' });
    expect(seen[0]!.headers.get('x-api-key')).toBe('test-key');
    expect(seen[0]!.headers.get('authorization')).toBeNull();
    expect(sent.rev).toBe(5);
    expect(sent.review).toEqual({ state: 'submitted', note: 'Ready for you', by_name: 'Wilma Writer', at: '2026-12-17T10:00:00Z' });
  });
});

interface Case {
  name: string;
  call(c: CopepodClient): Promise<unknown>;
  method: string;
  path: string;
  body?: unknown;
  status?: number;
  answer?: unknown;
}

const cases: Case[] = [
  { name: 'listContentMembers', call: (c) => members(c).listContentMembers('o1', 'a1'), method: 'GET', path: `${C}/members`, answer: { items: [member], invites: [invite] } },
  {
    name: 'inviteContentMember',
    call: (c) => members(c).inviteContentMember('o1', 'a1', 'pat@fixture.copepod.test', 'publisher'),
    method: 'POST',
    path: `${C}/members/invites`,
    body: { email: 'pat@fixture.copepod.test', role: 'publisher' },
    status: 201,
    answer: invite,
  },
  { name: 'revokeContentInvite', call: (c) => members(c).revokeContentInvite('o1', 'a1', 'i1'), method: 'DELETE', path: `${C}/members/invites/i1`, status: 204 },
  { name: 'setContentMemberRole', call: (c) => members(c).setContentMemberRole('o1', 'a1', 'u2', 'publisher'), method: 'PATCH', path: `${C}/members/u2`, body: { role: 'publisher' }, answer: member },
  { name: 'removeContentMember', call: (c) => members(c).removeContentMember('o1', 'a1', 'u2'), method: 'DELETE', path: `${C}/members/u2`, status: 204 },
  { name: 'sendBackContentEntry', call: (c) => members(c).sendBackContentEntry('o1', 'a1', 'e1', 5, 'Add a cover'), method: 'POST', path: `${C}/entries/e1/send-back`, body: { rev: 5, note: 'Add a cover' }, answer: entry({ review_state: 'sent_back' }) },
];

/** The platform-only calls: signed in, outside any app. */
const personal: Case[] = [
  { name: 'acceptContentInvite', call: (c) => members(c).acceptContentInvite('tok_1'), method: 'POST', path: '/api/platform/content-invites/tok_1/accept', answer: { org_id: 'o1', app_id: 'a1', role: 'writer' } },
  { name: 'myContentApps', call: (c) => members(c).myContentApps(), method: 'GET', path: '/api/platform/me/content-apps', answer: { items: [] } },
];

async function sent(call: (c: CopepodClient) => Promise<unknown>, answer: unknown, status: number, options = {}): Promise<[Seen, unknown]> {
  const { c, seen } = client(() => (status === 204 ? new Response(null, { status }) : json(status, answer)), options);
  const result = await call(c);
  expect(seen).toHaveLength(1);
  return [seen[0]!, result];
}

async function refused(call: (c: CopepodClient) => unknown, options: { apiKey?: string; token?: string } = {}) {
  const { c, seen } = client(() => json(200, {}), options);
  const err = await Promise.resolve()
    .then(() => call(c))
    .catch((e: unknown) => e);
  expect(err).toBeInstanceOf(CopepodError);
  expect(seen).toHaveLength(0);
  return err as CopepodError;
}

describe('content members: one request each', () => {
  it.each(cases)('$name', async ({ call, method, path, body, status = 200, answer = { ok: 1 } }) => {
    const [req, result] = await sent(call, answer, status, { apiKey: 'test-key' });
    expect([req.method, req.url.pathname, req.url.search]).toEqual([method, path, '']);
    expect(req.body === null || req.body === '' ? undefined : JSON.parse(req.body)).toEqual(body);
    expect(req.headers.get('x-api-key')).toBe('test-key');
    expect(req.headers.get('authorization')).toBeNull();
    expect(result).toEqual(status === 204 ? undefined : answer);
  });

  it.each(personal)('$name sends the dashboard session only', async ({ call, method, path, answer }) => {
    const [req, result] = await sent(call, answer, 200, { token: 'dash', apiKey: 'test-key' });
    expect([req.method, req.url.pathname, req.url.search, req.body]).toEqual([method, path, '', null]);
    expect(req.headers.get('authorization')).toBe('Bearer dash');
    expect(req.headers.get('x-api-key')).toBeNull();
    expect(result).toEqual(answer);
  });

  it('a session client sends only the bearer on the app routes', async () => {
    const { c, seen } = client(() => json(200, { items: [], invites: [] }), { token: 'dash', apiKey: 'test-key' });
    await members(c).listContentMembers('o1', 'a1');
    expect(seen[0]!.headers.get('authorization')).toBe('Bearer dash');
    expect(seen[0]!.headers.get('x-api-key')).toBeNull();
  });

  it('puts the token and ids in the path, encoded', async () => {
    const [req] = await sent((c) => members(c).acceptContentInvite('a-b_c.d'), { org_id: 'o', app_id: 'a', role: 'writer' }, 200, { token: 'dash' });
    expect(req.url.pathname).toBe('/api/platform/content-invites/a-b_c.d/accept');
  });
});

describe('content members: credentials', () => {
  const appUser = { token: 'user', sessionScope: { kind: 'app' as const, orgId: 'o1', appId: 'a1', collection: 'users' } };

  it('refuses the app calls without credentials, before sending', async () => {
    for (const { call } of cases) expect((await refused(call)).kind).toBe('auth');
    expect((await refused((c) => members(c).submitContentEntry('o1', 'a1', 'e1', 1, 'n'))).kind).toBe('auth');
  });

  it('refuses the personal calls to a key client and to an app user', async () => {
    for (const { call } of personal) {
      expect((await refused(call, { apiKey: 'test-key' })).kind).toBe('auth');
      expect((await refused(call, appUser)).kind).toBe('auth');
    }
  });

  it('never sends an app-user session on the app calls', async () => {
    expect((await refused((c) => members(c).listContentMembers('o1', 'a1'), appUser)).kind).toBe('auth');
  });
});

describe('content members: checks before sending', () => {
  const bad: [string, (c: CopepodClient) => unknown][] = [
    ['an empty org id', (c) => members(c).listContentMembers('', 'a1')],
    ['a user id that is a path', (c) => members(c).removeContentMember('o1', 'a1', 'u2/../x')],
    ['an invite id with a query', (c) => members(c).revokeContentInvite('o1', 'a1', 'i1?x=1')],
    ['a role that does not exist', (c) => members(c).inviteContentMember('o1', 'a1', 'pat@fixture.copepod.test', 'owner' as 'writer')],
    ['a role change to a role that does not exist', (c) => members(c).setContentMemberRole('o1', 'a1', 'u2', '' as 'writer')],
    ['an email without an @', (c) => members(c).inviteContentMember('o1', 'a1', 'pat', 'writer')],
    ['an empty invitation token', (c) => members(c).acceptContentInvite('')],
    ['an invitation token that is a path', (c) => members(c).acceptContentInvite('a/b')],
    ['an entry id that is a path', (c) => members(c).submitContentEntry('o1', 'a1', 'e1/../x', 1, 'n')],
    ['a rev that is not a whole number', (c) => members(c).sendBackContentEntry('o1', 'a1', 'e1', 1.5, 'n')],
  ];
  it.each(bad)('refuses %s', async (_name, call) => {
    expect((await refused(call, { apiKey: 'test-key', token: 'dash' })).kind).toBe('invalid_argument');
  });
});

describe('content members: errors', () => {
  const failure = (status: number, code: string, details?: unknown) =>
    CopepodError.fromResponse(status, JSON.stringify({ status, code, error: code, message: 'A full sentence.', ...(details ? { details } : {}) }));

  it('has a getter for each of the five codes and keeps their details', () => {
    expect(failure(409, 'content_member_exists', { email: 'a@fixture.copepod.test' }).isContentMemberExists).toBe(true);
    expect(failure(409, 'content_not_in_review').isContentNotInReview).toBe(true);
    expect(failure(409, 'content_needs_review').isContentNeedsReview).toBe(true);
    expect(failure(400, 'content_invite_invalid').isContentInviteInvalid).toBe(true);
    expect(failure(403, 'content_invite_wrong_account').isContentInviteWrongAccount).toBe(true);
    expect(failure(409, 'content_needs_review', { x: 1 }).details).toEqual({ x: 1 });
    expect(failure(409, 'content_slug_taken').isContentNeedsReview).toBe(false);
  });
});

describe('FakeCopepod: writers and publishers', () => {
  const keys = { cms: ['content:manage', 'content:write', 'content:publish'], writer: ['content:write'] };

  function setup() {
    const server = new FakeCopepod({ apiKeys: keys });
    server.addCollection({ name: 'users', type: 'auth' });
    const of = (options: { apiKey?: string; token?: string }) =>
      new CopepodClient({ baseUrl: 'http://copepod.test', fetch: server.fetch, ...options });
    server.content.addType('blog', { label: 'Blog', kind: 'collection', public: true, review: true, fields: [{ name: 'title', kind: 'text', required: true }] });
    return { server, cms: of({ apiKey: 'cms' }).contentMembers, of };
  }

  const failure = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as CopepodError);

  it('invites, lists, changes the role of and removes a person', async () => {
    const { server, cms } = setup();
    const invited = await cms.inviteContentMember('org1', 'app1', 'Pat@fixture.copepod.test', 'writer');
    expect(invited).toMatchObject({ email: 'pat@fixture.copepod.test', role: 'writer' });
    expect(JSON.stringify(invited)).not.toContain(server.content.people.tokenOf(invited.id));
    const first = await cms.listContentMembers('org1', 'app1');
    expect([first.items.length, first.invites.map((i) => i.id)]).toEqual([0, [invited.id]]);
    await cms.revokeContentInvite('org1', 'app1', invited.id);
    expect((await cms.listContentMembers('org1', 'app1')).invites).toEqual([]);

    server.content.people.addMember({ user_id: 'u9', email: 'wilma@fixture.copepod.test', name: 'Wilma', role: 'writer' });
    expect((await cms.inviteContentMember('org1', 'app1', 'wilma@fixture.copepod.test', 'writer').catch((e: unknown) => e) as CopepodError).isContentMemberExists).toBe(true);
    expect((await cms.setContentMemberRole('org1', 'app1', 'u9', 'publisher')).role).toBe('publisher');
    await cms.removeContentMember('org1', 'app1', 'u9');
    expect((await cms.listContentMembers('org1', 'app1')).items).toEqual([]);
  });

  it('a key without content:manage may not manage people', async () => {
    const { of } = setup();
    const err = await failure(of({ apiKey: 'writer' }).contentMembers.listContentMembers('org1', 'app1'));
    expect(err?.status).toBe(403);
  });

  it('accepts an invitation only with the matching signed-in account, once', async () => {
    const { server, cms, of } = setup();
    const invited = await cms.inviteContentMember('org1', 'app1', 'pat@fixture.copepod.test', 'publisher');
    const token = server.content.people.tokenOf(invited.id);
    const other = server.signIn('someone@fixture.copepod.test');
    const wrong = await failure(of({ token: other.token }).contentMembers.acceptContentInvite(token));
    expect(wrong?.isContentInviteWrongAccount).toBe(true);
    const pat = server.signIn('pat@fixture.copepod.test');
    const patApi = of({ token: pat.token }).contentMembers;
    expect(await patApi.acceptContentInvite(token)).toEqual({ org_id: 'org1', app_id: 'app1', role: 'publisher' });
    expect((await failure(patApi.acceptContentInvite(token)))?.isContentInviteInvalid).toBe(true);
    expect((await failure(patApi.acceptContentInvite('nope')))?.isContentInviteInvalid).toBe(true);
    expect((await patApi.myContentApps()).items).toEqual([
      { org_id: 'org1', org_name: 'org1', app_id: 'app1', app_name: 'app1', role: 'publisher' },
    ]);
    expect((await cms.listContentMembers('org1', 'app1')).items.map((m) => m.email)).toEqual(['pat@fixture.copepod.test']);
  });

  it('lists no apps for a person who is not a member', async () => {
    const { server, of } = setup();
    const nobody = server.signIn('nobody@fixture.copepod.test');
    expect((await of({ token: nobody.token }).contentMembers.myContentApps()).items).toEqual([]);
    expect((await failure(of({}).contentMembers.myContentApps()))?.kind).toBe('auth');
  });

  it('sends a draft for review and sends it back, and publishing clears the review', async () => {
    const { cms, of } = setup();
    const content = of({ apiKey: 'cms' }).app('org1', 'app1').content();
    const draft = await content.createEntry('blog', { title: 'Hi' });
    expect(draft.review ?? null).toBeNull();
    const none = await failure(cms.sendBackContentEntry('org1', 'app1', draft.id, draft.rev, 'Not yet'));
    expect(none?.isContentNotInReview).toBe(true);

    const submitted = await cms.submitContentEntry('org1', 'app1', draft.id, draft.rev, 'Ready');
    expect(submitted.review_state).toBe('submitted');
    expect(submitted.review).toMatchObject({ state: 'submitted', note: 'Ready' });
    expect(submitted.rev).toBe(draft.rev + 1);
    expect((await content.listEntries('blog', { status: 'review' })).items.map((e) => e.id)).toEqual([draft.id]);
    expect((await content.listEntries('blog', {})).counts?.review).toBe(1);

    const back = await cms.sendBackContentEntry('org1', 'app1', draft.id, submitted.rev, 'Add a cover');
    expect(back.review).toMatchObject({ state: 'sent_back', note: 'Add a cover' });
    expect((await content.listEntries('blog', { status: 'review' })).items).toEqual([]);

    const again = await cms.submitContentEntry('org1', 'app1', draft.id, back.rev, 'Done');
    const live = await content.publish(draft.id, { rev: again.rev });
    expect([live.review ?? null, live.review_state ?? null]).toEqual([null, null]);
  });

  it('refuses a submit with a stale rev, and a submit with nothing to submit', async () => {
    const { cms, of } = setup();
    const content = of({ apiKey: 'cms' }).app('org1', 'app1').content();
    const draft = await content.createEntry('blog', { title: 'Hi' });
    expect((await failure(cms.submitContentEntry('org1', 'app1', draft.id, draft.rev + 7, 'x')))?.isContentRevisionConflict).toBe(true);
    const live = await content.publish(draft.id, { rev: draft.rev });
    expect((await failure(cms.submitContentEntry('org1', 'app1', draft.id, live.rev, 'x')))?.isContentNothingToPublish).toBe(true);
  });
});

describe('content members: the scoped wrappers of client.app(org, app).content()', () => {
  const scoped = (c: CopepodClient) => c.app('o1', 'a1').content();
  const wrapped: { name: string; call(c: CopepodClient): Promise<unknown>; method: string; path: string; body?: unknown; answer: unknown; status?: number }[] = [
    { name: 'submit', call: (c) => scoped(c).submit('e1', 4, 'Ready for you'), method: 'POST', path: `${C}/entries/e1/submit`, body: { rev: 4, note: 'Ready for you' }, answer: entry() },
    { name: 'sendBack', call: (c) => scoped(c).sendBack('e1', 5, 'Add a cover'), method: 'POST', path: `${C}/entries/e1/send-back`, body: { rev: 5, note: 'Add a cover' }, answer: entry({ review_state: 'sent_back' }) },
    { name: 'listMembers', call: (c) => scoped(c).listMembers(), method: 'GET', path: `${C}/members`, answer: { items: [member], invites: [invite] } },
    { name: 'inviteMember', call: (c) => scoped(c).inviteMember('pat@fixture.copepod.test', 'publisher'), method: 'POST', path: `${C}/members/invites`, body: { email: 'pat@fixture.copepod.test', role: 'publisher' }, answer: invite, status: 201 },
    { name: 'revokeInvite', call: (c) => scoped(c).revokeInvite('i1'), method: 'DELETE', path: `${C}/members/invites/i1`, answer: null, status: 204 },
    { name: 'setMemberRole', call: (c) => scoped(c).setMemberRole('u2', 'publisher'), method: 'PATCH', path: `${C}/members/u2`, body: { role: 'publisher' }, answer: { ...member, role: 'publisher' } },
    { name: 'removeMember', call: (c) => scoped(c).removeMember('u2'), method: 'DELETE', path: `${C}/members/u2`, answer: null, status: 204 },
  ];

  it.each(wrapped)('$name sends what the client call sends', async ({ call, method, path, body, answer, status = 200 }) => {
    const { c, seen } = client(() => (status === 204 ? new Response(null, { status }) : json(status, answer)), { apiKey: 'test-key' });
    const result = await call(c);
    expect(seen).toHaveLength(1);
    expect([seen[0]!.method, seen[0]!.url.pathname]).toEqual([method, path]);
    expect(seen[0]!.body === null || seen[0]!.body === '' ? undefined : JSON.parse(seen[0]!.body)).toEqual(body);
    expect(seen[0]!.headers.get('x-api-key')).toBe('test-key');
    expect(result).toEqual(status === 204 ? undefined : answer);
  });

  it.each([
    ['a role that is not writer or publisher', (c: CopepodClient) => scoped(c).inviteMember('pat@fixture.copepod.test', 'owner' as never)],
    ['an email that is not one', (c: CopepodClient) => scoped(c).inviteMember('pat', 'writer')],
    ['a role change to owner', (c: CopepodClient) => scoped(c).setMemberRole('u2', 'owner' as never)],
    ['a user id that is a path', (c: CopepodClient) => scoped(c).removeMember('u2/../x')],
    ['a rev that is not whole', (c: CopepodClient) => scoped(c).submit('e1', 1.5, 'n')],
  ])('refuses %s before sending', async (_name, call) => {
    const { c, seen } = client(() => json(200, {}), { apiKey: 'test-key' });
    await expect(call(c)).rejects.toMatchObject({ kind: 'invalid_argument' });
    expect(seen).toHaveLength(0);
  });
});
