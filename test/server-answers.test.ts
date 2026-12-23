// Answers whose shape the SDK had wrong, with bodies recorded from a real server.
import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { client, json } from './helpers.js';

const at = (body: unknown) => client(() => json(200, body), { token: 't' });
const AT = '2026-12-22T23:30:09Z';
const ticket = {
  id: 't1', org_id: 'o1', subject: 'Help', description: 'It broke', status: 'open', priority: 'normal',
  assigned_to: 'u2', created_by: 'u1', created: AT, updated: AT,
};

describe('the name of an uploaded ticket attachment', () => {
  const sent = async (name: string) => {
    const row = { id: 'a1', ticket_id: 't1', file_name: name, stored_key: 'k', content_type: 'image/png', file_size: 3, uploaded_by: 'u1', created: AT };
    const { c, seen } = client(() => json(200, row), { token: 't' });
    expect(await c.tickets.uploadAttachment('o1', 'a1', 't1', new Uint8Array([1, 2, 3]), name, 'image/png')).toMatchObject({ file_name: name });
    return seen[0]!.headers.get('content-disposition');
  };

  it('goes as it is when it is plain', async () => {
    expect(await sent('screen shot.png')).toBe('attachment; filename="screen shot.png"');
  });

  it('is also sent encoded when a header cannot hold it', async () => {
    expect(await sent('schermata è.png')).toBe('attachment; filename="schermata _.png"; filename*=UTF-8\'\'schermata%20%C3%A8.png');
    // macOS puts a narrow no-break space before AM and PM.
    expect(await sent('Screenshot 10.15.00\u202fAM.png'))
      .toBe('attachment; filename="Screenshot 10.15.00_AM.png"; filename*=UTF-8\'\'Screenshot%2010.15.00%E2%80%AFAM.png');
    expect(await sent('it\'s "(1)"*.png')).toBe('attachment; filename="it\'s _(1)_*.png"; filename*=UTF-8\'\'it%27s%20%22%281%29%22%2A.png');
  });

  it('is refused with control characters or broken text', async () => {
    for (const name of ['a\r\nX: 1.png', 'a\u0000.png', 'a\ud800.png']) {
      await expect(sent(name)).rejects.toMatchObject({ kind: 'invalid_argument' });
    }
  });
});

describe('answers as the server sends them', () => {
  it('login says that a second factor is needed', async () => {
    const { c } = at({ mfa_required: true, mfa_token: 'pending-token' });
    const err = await c.platformAuth.login('a@example.invalid', 'pw').catch((e: unknown) => e);
    expect(err).toMatchObject({ kind: 'mfa_required', mfaChallenge: { mfa_required: true, mfa_token: 'pending-token' } });
    expect(inspect(err) + JSON.stringify(err)).not.toContain('pending-token');
  });

  it('getBillingStatus reads the plan and its entitlements', async () => {
    const entitlements = [{ feature_key: 'apps', limit_value: '5' }];
    const { c } = at({ plan: 'pro', status: 'active', current_period_end: AT, entitlements });
    expect(await c.billing.getBillingStatus('o1')).toMatchObject({ plan_id: 'pro', status: 'active', entitlements });
  });

  it('createCheckout reads the payment and its address', async () => {
    const { c } = at({ payment_id: 'tr_1', checkout_url: 'https://pay.example/tr_1' });
    expect(await c.billing.createCheckout('o1', {})).toMatchObject({ id: 'tr_1', url: 'https://pay.example/tr_1' });
  });

  it('a support ticket comes out of its envelope', async () => {
    const comment = { id: 'c1', ticket_id: 't1', author_id: 'u2', body: 'Looking', created: AT };
    const read = { id: 't1', user_id: 'u1', assigned_to_id: 'u2' };
    const { c } = at({ ticket, comments: [comment] });
    expect(await c.tickets.getSupportTicket('o1', 't1')).toMatchObject(read);
    const detail = await c.tickets.getSupportTicketWithComments('o1', 't1');
    expect(detail.ticket).toMatchObject(read);
    expect(detail.comments).toMatchObject([{ content: 'Looking', user_id: 'u2' }]);
    expect((await at([ticket]).c.tickets.listSupportTickets('o1')).items).toMatchObject([read]);
    expect(await at(ticket).c.tickets.createSupportTicket('o1', {})).toMatchObject(read);
    expect(await at(ticket).c.tickets.updateSupportTicket('o1', 't1', {})).toMatchObject(read);
    expect(await at(comment).c.tickets.addSupportComment('o1', 't1', { body: 'Looking' })).toMatchObject({ content: 'Looking', user_id: 'u2' });
  });

  it('getCdnRules unwraps the rules, or null when there are none', async () => {
    const cdn = { id: 'c1', app_id: 'a1', cache_control: 'max-age=60', created: AT, updated: AT };
    expect(await at({ cdn }).c.cdn.getCdnRules('a1')).toEqual(cdn);
    expect(await at({ cdn: null }).c.cdn.getCdnRules('a1')).toBeNull();
  });

  it('executeRebalance reads the answer of a single node', async () => {
    const idle = { executed: 0, message: 'groups are already balanced' };
    expect(await at(idle).c.cluster.executeRebalance()).toMatchObject({ accepted: 0, move_ids: [], skipped: [] });
    const moved = { executed: 1, move_ids: ['mv-1'], message: '1 shard(s) moved' };
    expect(await at(moved).c.cluster.executeRebalance()).toMatchObject({ accepted: 1, move_ids: ['mv-1'] });
  });

  it('getResources reads every disk', async () => {
    const { c } = at({ disk: [{ path: '/', total_bytes: 100, used_bytes: 40, available_bytes: 60 }] });
    expect((await c.dashboard.getResources()).disk).toMatchObject([{ path: '/', total: 100, used: 40, available: 60 }]);
  });

  it('deleteConfigEntry sends the key', async () => {
    const { c, seen } = at({ deleted: true });
    await c.environments.deleteConfigEntry('a1', 'theme&x');
    await c.environments.deleteConfigEntry('a1', 'theme', 'staging');
    expect(seen.map((s) => [s.method, s.url.pathname, s.url.search])).toEqual([
      ['DELETE', '/api/platform/apps/a1/config', '?key=theme%26x'],
      ['DELETE', '/api/platform/apps/a1/config', '?key=theme&env=staging'],
    ]);
  });

  it('paid changes send the caller\'s key', async () => {
    const { c, seen } = at({ payment_id: 'tr_1', checkout_url: 'https://pay.example/tr_1' });
    expect(await c.billing.createCheckoutIdempotent('o1', 'order-1', {})).toMatchObject({ id: 'tr_1' });
    await c.billing.changeAppUserPlanIdempotent('o1', 'a1', 'users', 'order-1', { target_plan: 'pro' } as never);
    await c.addons.addSubscriptionAddonIdempotent('o1', 'a1', 'export', 'order-1');
    await c.addons.cancelSubscriptionAddonIdempotent('o1', 'a1', 'export', 'order-1');
    const app = '/api/platform/orgs/o1/apps/a1';
    expect(seen.map((s) => [s.method, s.url.pathname, s.headers.get('idempotency-key')])).toEqual([
      ['POST', '/api/platform/orgs/o1/billing/checkout', 'order-1'],
      ['POST', `${app}/auth/users/me/subscription/change`, 'order-1'],
      ['POST', `${app}/subscription/addons`, 'order-1'],
      ['DELETE', `${app}/subscription/addons/export`, 'order-1'],
    ]);
    await expect(c.billing.createCheckoutIdempotent('o1', 'not a key', {})).rejects.toMatchObject({ kind: 'invalid_argument' });
  });
});
