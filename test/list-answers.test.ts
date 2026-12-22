// List answers as a real server sends them: only some routes answer with a page object, others
// with a bare array or with `{ items }` alone.
import { describe, expect, it } from 'vitest';
import type { CopepodClient } from '../src/index.js';
import { client, json } from './helpers.js';

const at = (body: unknown) => client(() => json(200, body), { token: 't' });
const row = { id: 'x1' };

const calls: [string, string, (c: CopepodClient) => Promise<unknown>][] = [
  ['listOrgs', 'orgs', (c) => c.orgs.listOrgs()],
  ['listApps', 'orgs/o1/apps', (c) => c.apps.listApps('o1')],
  ['listOrgMembers', 'orgs/o1/members', (c) => c.orgs.listOrgMembers('o1')],
  ['listInvites', 'orgs/o1/invites', (c) => c.orgInvites.listInvites('o1')],
  ['listPlansAdmin', 'plans', (c) => c.plans.listPlansAdmin()],
  ['listRoles', 'orgs/o1/apps/a1/roles', (c) => c.roles.listRoles('o1', 'a1')],
  ['listUserRoles', 'orgs/o1/apps/a1/users/u1/roles', (c) => c.roles.listUserRoles('o1', 'a1', 'u1')],
  ['listUsers', 'users', (c) => c.users.listUsers()],
  ['listBuckets', 'orgs/o1/buckets', (c) => c.buckets.listBuckets('o1')],
  ['getEntitlements', 'orgs/o1/entitlements', (c) => c.entitlements.getEntitlements('o1')],
  ['listEnvs', 'apps/a1/envs', (c) => c.environments.listEnvs('a1')],
  ['getConfig', 'apps/a1/config', (c) => c.environments.getConfig('a1')],
  ['listRetentionPolicies', 'orgs/o1/retention', (c) => c.governance.listRetentionPolicies('o1')],
  ['listExports', 'orgs/o1/exports', (c) => c.governance.listExports('o1')],
  ['listDsarRequests', 'orgs/o1/dsar', (c) => c.governance.listDsarRequests('o1')],
  ['listIamRoles', 'orgs/o1/roles', (c) => c.iam.listIamRoles('o1')],
  ['listPolicyBindings', 'orgs/o1/policy-bindings', (c) => c.iam.listPolicyBindings('o1')],
  ['listServiceAccounts', 'orgs/o1/service-accounts', (c) => c.iam.listServiceAccounts('o1')],
  ['listJobs', 'apps/a1/jobs', (c) => c.jobs.listJobs('a1')],
  ['listMediaJobs', 'apps/a1/media/jobs', (c) => c.mediaJobs.listMediaJobs('a1')],
  ['listErrors', 'apps/a1/errors', (c) => c.observability.listErrors('a1')],
  ['listAlerts', 'apps/a1/alerts', (c) => c.observability.listAlerts('a1')],
  ['listQueues', 'apps/a1/queues', (c) => c.queues.listQueues('a1')],
  ['listSchedules', 'apps/a1/schedules', (c) => c.schedules.listSchedules('a1')],
  ['listMacros', 'orgs/o1/support/macros', (c) => c.supportMacros.listMacros('o1')],
  ['listSupportTickets', 'orgs/o1/support/tickets', (c) => c.tickets.listSupportTickets('o1')],
];

describe('list answers', () => {
  const full = { page: 1, per_page: 1, total_items: 1, total_pages: 1, items: [row] };

  it.each(calls)('%s reads a bare array, items alone and a page object', async (_name, route, call) => {
    for (const body of [[row], { items: [row] }]) {
      const { c, seen } = at(body);
      expect(await call(c)).toEqual(full);
      expect(seen[0]!.url.pathname).toBe(`/api/platform/${route}`);
    }
    const page = { page: 2, per_page: 20, total_items: 21, total_pages: 2, items: [row] };
    expect(await call(at(page).c)).toEqual(page);
  });

  it('refuses an answer without items', async () => {
    await expect(at({ page: 1 }).c.orgs.listOrgs()).rejects.toMatchObject({ kind: 'decode' });
  });
});

describe('answers with another shape than a page', () => {
  it('listAchievements unwraps items', async () => {
    expect(await at({ items: [{ id: 'h1', name: 'First' }] }).c.appUsers.listAchievements('o1', 'a1')).toEqual([{ id: 'h1', name: 'First' }]);
  });

  it('the dashboard series are one object each', async () => {
    const graphs = await at({
      hours: 24,
      hourly_distribution: [{ hour: '2026-12-22T22:00:00Z', count: 55 }],
      status_distribution: [{ status_group: '2xx', count: 50 }],
      top_handlers: [{ handler_group: 'collections', handler_action: 'create', count: 2 }],
    }).c.dashboard.getDashboardGraphs(24);
    expect(graphs.hourly_distribution[0]?.count).toBe(55);
    expect(graphs.top_handlers[0]?.handler_action).toBe('create');
    const metrics = await at({
      hours: 24,
      points: [{ timestamp: '2026-12-22T22:32:59Z', cpu_percent: 5.1, memory_used_bytes: 1, memory_total_bytes: 2 }],
    }).c.dashboard.getServerMetrics(24);
    expect(metrics.points[0]?.cpu_percent).toBe(5.1);
  });

  it('billing.listPlans reads the platform plans', async () => {
    const { c, seen } = at([{ id: 'plan_trial', name: 'Trial', slug: 'trial', price_monthly: 900, features: { highlighted: false } }]);
    const [plan] = await c.billing.listPlans('o1');
    expect(seen[0]!.url.pathname).toBe('/api/platform/plans');
    expect(plan?.price_monthly).toBe(900);
    await expect(c.billing.listPlans('../x')).rejects.toMatchObject({ kind: 'invalid_argument' });
  });
});

describe('app users and logs', () => {
  it('getAppUser unwraps the user from its roles, stats and achievements', async () => {
    const { c } = at({ user: { id: 'u1', email: 'a@x.test' }, roles: [], stats: {}, achievements: [] });
    expect(await c.appUsers.getAppUser('o1', 'a1', 'u1')).toEqual({ id: 'u1', email: 'a@x.test' });
  });

  it('a log entry keeps the server names, with action and ip filled in', async () => {
    const log = { id: 'l1', handler_group: 'collections', handler_action: 'list', ip_address: '203.0.113.7', status_code: 200, created: 't' };
    const read = { ...log, action: 'list', ip: '203.0.113.7' };
    const page = { page: 1, per_page: 50, total_items: 135, total_pages: 3 };
    expect(await at({ ...page, items: [log] }).c.logs.listLogs()).toEqual({ ...page, items: [read] });
    expect(await at(log).c.logs.getLog('l1')).toEqual(read);
  });

  it('listActions keeps the server names, with key and group filled in', async () => {
    const action = { id: 'n1', action_key: 'records.create', name: 'Create record', description: 'd', handler_group: 'records' };
    expect(await at([action]).c.actions.listActions()).toEqual([{ ...action, key: 'records.create', group: 'records' }]);
  });

  it('getLogStats holds the totals and the series', async () => {
    const answer = {
      hours: 24,
      stats: { total_requests: 136, success_count: 130, error_count: 5, exception_count: 1, avg_duration_ms: 2.5, requests_last_24h: 136, errors_last_24h: 6 },
      hourly_distribution: [{ hour: '2026-12-22T22:00:00Z', count: 136 }],
      status_distribution: [{ status_group: '2xx', count: 130 }],
      top_handlers: [{ handler_group: 'roles', handler_action: 'list', count: 7 }],
    };
    const stats = await at(answer).c.logs.getLogStats();
    // Typed, so `npm run typecheck` fails when the model and the server drift apart.
    const total: number = stats.stats.total_requests;
    expect(total).toBe(136);
    expect(stats.top_handlers[0]?.handler_group).toBe('roles');
  });

  it('the action matrix is read and written at action-matrix', async () => {
    const read = at([{ action_key: 'records.create', allowed_role_ids: ['r1'] }]);
    await read.c.actions.getActionMatrix('o1', 'a1');
    expect(read.seen[0]!.url.pathname).toBe('/api/platform/orgs/o1/apps/a1/action-matrix');
    const written = at({ updated: true });
    await written.c.actions.updateActionMatrix('o1', 'a1', 'records.create', { role_ids: ['r1'] });
    expect(written.seen[0]!.method).toBe('PUT');
    expect(written.seen[0]!.url.pathname).toBe('/api/platform/orgs/o1/apps/a1/action-matrix/records.create');
  });

  it('platform MFA enrolment and settings use the routes the server has', async () => {
    const setup = at({ qr_svg: '<svg/>', totp_uri: 'otpauth://totp/x', recovery_codes: [] });
    await setup.c.platformAuth.mfaSetup();
    expect([setup.seen[0]!.method, setup.seen[0]!.url.pathname]).toEqual(['POST', '/api/platform/auth/mfa/enroll']);
    const enable = at({ message: 'MFA enabled' });
    await enable.c.platformAuth.mfaEnable('123456');
    expect([enable.seen[0]!.method, enable.seen[0]!.url.pathname]).toEqual(['POST', '/api/platform/auth/mfa/confirm-enroll']);
    const settings = at({});
    await settings.c.settings.updatePlatformSettings({ settings: { smtp_host: 'x' } });
    expect([settings.seen[0]!.method, settings.seen[0]!.url.pathname]).toEqual(['PATCH', '/api/platform/settings']);
  });

  it('cleanupLogs deletes, which is the route the server has', async () => {
    const { c, seen } = at({ deleted: 3, retention_days: 30 });
    await c.logs.cleanupLogs(30);
    expect(seen[0]!.method).toBe('DELETE');
    expect(seen[0]!.url.search).toBe('?days=30');
  });
});

describe('a collection', () => {
  const wire = { id: 'c1', app_id: 'a1', name: 'notes', type: 'base', schema: [{ name: 'title', type: 'text' }], created: 't', updated: 't' };

  it.each<[string, unknown, (c: CopepodClient) => Promise<unknown>]>([
    ['listed', [wire], async (c) => (await c.collections.listCollections('o1', 'a1')).items[0]],
    ['read', wire, (c) => c.collections.getCollection('o1', 'a1', 'c1')],
    ['created', wire, (c) => c.collections.createCollection('o1', 'a1', {})],
    ['updated', wire, (c) => c.collections.updateCollection('o1', 'a1', 'c1', {})],
  ])('keeps its type and fields when %s, under both names', async (_how, body, call) => {
    expect(await call(at(body).c)).toEqual({ ...wire, collection_type: 'base', fields: wire.schema });
  });
});
