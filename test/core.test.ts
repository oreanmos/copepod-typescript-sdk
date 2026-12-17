import { describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError, InMemoryTokenStore, isCopepodError } from '../src/index.js';
import { BASE, client, json, jwt, mockFetch } from './helpers.js';

describe('credentials', () => {
  it('sends the bearer token and never the API key with it', async () => {
    const { c, seen } = client(() => json(200, { ok: true }), { token: 'tok', apiKey: 'key' });
    await c.get('api/platform/orgs');
    expect(seen[0]!.headers.get('authorization')).toBe('Bearer tok');
    expect(seen[0]!.headers.get('x-api-key')).toBeNull();
  });

  it('falls back to the API key (and X-User-Id) without a session', async () => {
    const { c, seen } = client(() => json(200, {}), { apiKey: 'key', userId: 'user_1' });
    await c.get('api/platform/orgs');
    expect(seen[0]!.headers.get('x-api-key')).toBe('key');
    expect(seen[0]!.headers.get('x-user-id')).toBe('user_1');
    expect(seen[0]!.headers.get('authorization')).toBeNull();
  });

  it('forUser shares settings and sends another X-User-Id', async () => {
    const { c, seen } = client(() => json(200, {}), { apiKey: 'key' });
    await c.forUser('alice').get('x');
    expect(seen[0]!.headers.get('x-user-id')).toBe('alice');
    expect(() => c.forUser('not valid!')).toThrow(CopepodError);
  });

  it('refuses an API-key-only call without a key', async () => {
    const { c, seen } = client();
    await expect(c.trust.moderate('o', 'a', { purpose: 'comment', subject_ref: 'post:1', text: 'hi', reviewer: 'app' })).rejects.toMatchObject({
      kind: 'auth',
    });
    expect(seen).toHaveLength(0);
  });

  it('rejects a bad base URL and a padded key', () => {
    expect(() => new CopepodClient({ baseUrl: 'ftp://x' })).toThrow(/http or https/);
    expect(() => new CopepodClient({ baseUrl: BASE, apiKey: ' k' })).toThrow(/whitespace/);
  });
});

describe('errors', () => {
  it('maps a coded error body', async () => {
    const { c } = client(() => json(409, { code: 'revision_conflict', message: 'changed', current_rev: 4 }));
    const e = await c.get('x').catch((e: unknown) => e);
    expect(isCopepodError(e)).toBe(true);
    const err = e as CopepodError;
    expect(err.status).toBe(409);
    expect(err.code).toBe('revision_conflict');
    expect(err.message).toBe('changed');
    expect(err.isRevisionConflict).toBe(true);
    expect(err.revisionConflictDetails?.current_rev).toBe(4);
  });

  it('keeps a text body, truncated', async () => {
    const { c } = client(() => new Response('x'.repeat(2000), { status: 500 }), { retry: { maxAttempts: 1 } });
    const err = (await c.get('x').catch((e: unknown) => e)) as CopepodError;
    expect(err.status).toBe(500);
    expect(err.message.length).toBeLessThan(600);
  });

  it('reads Retry-After', async () => {
    const { c } = client(() => json(429, { code: 'rate_limited', message: 'slow' }, { 'retry-after': '2' }), { retry: { maxAttempts: 1 } });
    const err = (await c.get('x').catch((e: unknown) => e)) as CopepodError;
    expect(err.retryAfterMs).toBe(2000);
    expect(err.isRateLimited).toBe(true);
  });
});

describe('retries', () => {
  it('retries a GET on 503 and then succeeds', async () => {
    const { c, seen } = client((_r, n) => (n < 3 ? json(503, { message: 'busy' }) : json(200, { ok: 1 })));
    await expect(c.get('x')).resolves.toEqual({ ok: 1 });
    expect(seen).toHaveLength(3);
  });

  it('does not retry a plain POST', async () => {
    const { c, seen } = client(() => json(503, { message: 'busy' }));
    await expect(c.post('x', {})).rejects.toMatchObject({ status: 503 });
    expect(seen).toHaveLength(1);
  });

  it('retries an idempotent POST and keeps its Idempotency-Key', async () => {
    const { c, seen } = client((_r, n) => (n === 1 ? json(502, {}) : json(200, { id: 'p1' })));
    await c.products.purchaseProduct('o', 'a', 'users', 'pro-plan', 'key-1', { redirect_url: ' https://x.test/back ' });
    expect(seen).toHaveLength(2);
    expect(seen[1]!.headers.get('idempotency-key')).toBe('key-1');
    expect(JSON.parse(seen[1]!.body!)).toEqual({ redirect_url: 'https://x.test/back', billing_country: null });
  });

  it('turns a dead connection into a network error after the retries', async () => {
    const c = new CopepodClient({
      baseUrl: BASE,
      retry: { baseDelayMs: 1, maxDelayMs: 1 },
      fetch: async () => {
        throw new TypeError('connection refused');
      },
    });
    await expect(c.get('x')).rejects.toMatchObject({ kind: 'network', isNetwork: true });
  });

  it('times out', async () => {
    const c = new CopepodClient({
      baseUrl: BASE,
      timeoutMs: 20,
      retry: { maxAttempts: 1 },
      fetch: (_u, init) =>
        new Promise((_res, rej) => init?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')))),
    });
    await expect(c.get('x')).rejects.toMatchObject({ kind: 'network', timedOut: true });
  });
});

describe('session refresh', () => {
  it('refreshes once on a 401 and replays, for concurrent requests too', async () => {
    let refreshes = 0;
    const { c, seen } = client(
      (r) => {
        if (r.url.pathname === '/api/platform/auth/refresh') {
          refreshes++;
          return json(200, { token: 'new', refresh_token: 'r2', expires_in: 900 });
        }
        return r.headers.get('authorization') === 'Bearer new' ? json(200, { ok: true }) : json(401, { message: 'expired' });
      },
      { token: 'old', refreshToken: 'r1' },
    );
    const [a, b] = await Promise.all([c.get('x'), c.get('y')]);
    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
    expect(refreshes).toBe(1);
    expect(c.currentSession?.token).toBe('new');
    expect(c.currentSession?.refreshToken).toBe('r2');
    expect(JSON.parse(seen.find((s) => s.url.pathname.endsWith('/refresh'))!.body!)).toEqual({ refresh_token: 'r1' });
  });

  it('ends the session when the refresh is refused', async () => {
    const changes: unknown[] = [];
    const { c } = client((r) => (r.url.pathname.endsWith('/refresh') ? json(401, { message: 'revoked' }) : json(401, { message: 'expired' })), {
      token: 'old',
      refreshToken: 'r1',
      onSessionChange: (s) => changes.push(s),
    });
    await expect(c.get('x')).rejects.toMatchObject({ status: 401 });
    expect(c.currentSession).toBeNull();
    expect(changes.at(-1)).toBeNull();
  });

  it('refreshes before a request when the token is about to expire', async () => {
    const now = 1_000_000_000_000;
    const { c, seen } = client(
      (r) => (r.url.pathname.endsWith('/refresh') ? json(200, { token: jwt(now / 1000 + 900), refresh_token: 'r2' }) : json(200, {})),
      { token: jwt(now / 1000 + 10), refreshToken: 'r1', now: () => now },
    );
    await c.get('x');
    expect(seen.map((s) => s.url.pathname)).toEqual(['/api/platform/auth/refresh', '/x']);
  });

  it('uses the app refresh route for an app-user session', async () => {
    const { c, seen } = client((r) => (r.url.pathname.includes('auth-refresh') ? json(200, { token: 't2' }) : json(401, {})), {
      token: 't1',
      refreshToken: 'r1',
      sessionScope: { kind: 'app', orgId: 'o', appId: 'a', collection: 'members' },
    });
    await c.get('x').catch(() => undefined);
    expect(seen[1]!.url.pathname).toBe('/api/platform/orgs/o/apps/a/auth/members/auth-refresh');
  });

  it('loads the stored session before the first request', async () => {
    const store = new InMemoryTokenStore();
    await store.set({ token: 'stored', refreshToken: null, scope: { kind: 'platform' } });
    const { c, seen } = client(() => json(200, {}), { tokenStore: store });
    await c.get('x');
    expect(seen[0]!.headers.get('authorization')).toBe('Bearer stored');
  });
});

describe('redirects', () => {
  it('does not carry credentials to another origin', async () => {
    const { c, seen } = client(() => new Response(null, { status: 302, headers: { location: 'https://evil.test/steal' } }), {
      token: 't',
      retry: { maxAttempts: 1 },
    });
    await expect(c.get('x')).rejects.toMatchObject({ kind: 'network' });
    expect(seen).toHaveLength(1);
  });

  it('follows a same-origin redirect with the credentials', async () => {
    const { c, seen } = client((r) => (r.url.pathname === '/x' ? new Response(null, { status: 307, headers: { location: '/y' } }) : json(200, { at: 'y' })), {
      token: 't',
    });
    await expect(c.get('x')).resolves.toEqual({ at: 'y' });
    expect(seen[1]!.headers.get('authorization')).toBe('Bearer t');
  });
});

describe('paths', () => {
  it('refuses ids that would change the route, before any request', async () => {
    const m = mockFetch();
    const c = new CopepodClient({ baseUrl: BASE, fetch: m.fetch, token: 't' });
    for (const bad of ['..', 'a/b', 'a?b', '', ' a']) {
      await expect(c.apps.getApp('org', bad)).rejects.toMatchObject({ kind: 'invalid_argument' });
    }
    expect(m.seen).toHaveLength(0);
  });

  it('encodes ids and keeps the base path', async () => {
    const m = mockFetch(() => json(200, {}));
    const c = new CopepodClient({ baseUrl: 'https://host.test/copepod', fetch: m.fetch, token: 't' });
    await c.apps.getApp('org 1', 'app');
    expect(m.seen[0]!.url.href).toBe('https://host.test/copepod/api/platform/orgs/org%201/apps/app');
  });
});

describe('a request that carries a preview token', () => {
  it('does not follow a redirect to another origin, whatever credentials it has', async () => {
    const { c, seen } = client(() => new Response(null, { status: 302, headers: { location: 'https://evil.test/steal' } }), { retry: { maxAttempts: 1 } });
    await expect(c.json({ method: 'GET', path: 'x', headers: { 'X-Content-Preview': 'tok.sig' }, auth: 'none' })).rejects.toMatchObject({ kind: 'network' });
    expect(seen).toHaveLength(1);
  });
});
