import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopepodClient, readSse, type SseEvent } from '../src/index.js';
import { BASE, client, json } from './helpers.js';

function sseBody(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(enc.encode(c));
      controller.close();
    },
  });
}

const sse = (chunks: string[]) => new Response(sseBody(chunks), { status: 200, headers: { 'content-type': 'text/event-stream' } });

describe('readSse', () => {
  it('parses events split across chunks, with ids, comments and CRLF', async () => {
    const out: SseEvent[] = [];
    for await (const e of readSse(sseBody([': hi\r\nevent: rec', 'ord\r\nid: 7\r\ndata: {"a"', ':1}\r\n\r\ndata: one\ndata: two\n\n']))) out.push(e);
    expect(out).toEqual([
      { event: 'record', data: '{"a":1}', id: '7' },
      { event: 'message', data: 'one\ntwo', id: '7' },
    ]);
  });
});

describe('realtime', () => {
  it('subscribes with query filters and Last-Event-ID, yielding record events only', async () => {
    const { c, seen } = client(() =>
      sse([
        'event: ping\ndata: {}\n\n',
        'event: record\nid: 5\ndata: {"id":5,"action":"create","collection":"posts","record":{"id":"p1"}}\n\n',
      ]),
      { token: 't' },
    );
    const sub = await c.records.subscribeWithOptions('o', 'a', { collections: ['posts'], actions: ['create'], last_event_id: 4 });
    const events = [];
    for await (const e of sub) events.push(e);
    expect(events).toHaveLength(1);
    expect(events[0]!.record).toEqual({ id: 'p1' });
    const req = seen[0]!;
    expect(req.url.pathname).toBe('/api/platform/orgs/o/apps/a/realtime');
    expect(req.url.searchParams.get('collections')).toBe('posts');
    expect(req.headers.get('last-event-id')).toBe('4');
    expect(req.url.search).not.toContain('t=');
    expect(req.headers.get('authorization')).toBe('Bearer t');
  });

  it('reports an undecodable event as a decode error', async () => {
    const { c } = client(() => sse(['event: record\ndata: not json\n\n']), { token: 't' });
    const sub = await c.records.subscribe('o', 'a');
    await expect((async () => {
      for await (const _ of sub) void _;
    })()).rejects.toMatchObject({ kind: 'decode' });
  });
});

describe('AI chat stream', () => {
  it('posts stream: true and stops at [DONE]', async () => {
    const { c, seen } = client(() => sse(['data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n', 'data: {"choices":[{"delta":{"content":"lo"}}]}\n\ndata: [DONE]\n\ndata: {"late":1}\n\n']), {
      token: 't',
    });
    const chunks = [];
    for await (const ch of await c.ai.aiChatStream('o', 'a', 'users', { model: 'm', messages: [] })) chunks.push(ch);
    expect(chunks).toHaveLength(2);
    expect(JSON.parse(seen[0]!.body!).stream).toBe(true);
  });
});

describe('browser guard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('refuses an API key in a browser', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});
    expect(() => new CopepodClient({ baseUrl: BASE, apiKey: 'secret' })).toThrow(/server secret/);
    expect(() => new CopepodClient({ baseUrl: BASE, apiKey: 'secret', dangerouslyAllowBrowser: true })).not.toThrow();
    expect(() => new CopepodClient({ baseUrl: BASE, token: 'user-token' })).not.toThrow();
  });
});

describe('scoped clients', () => {
  it('fills in org, app and collection', async () => {
    const { c, seen } = client(() => json(200, { items: [], page: 1, per_page: 20, total_items: 0, total_pages: 0 }), { token: 't' });
    await c.app('o', 'a').records('posts').query().filter('x = 1').sort('-created').perPage(5).list();
    const u = seen[0]!.url;
    expect(u.pathname).toBe('/api/platform/orgs/o/apps/a/records/posts');
    expect(u.searchParams.get('filter')).toBe('x = 1');
    expect(u.searchParams.get('sort')).toBe('-created');
    expect(u.searchParams.get('per_page')).toBe('5');
  });

  it('withDefaults feeds the app-user layer', async () => {
    const { c, seen } = client(() => json(200, { message: 'sent' }));
    await c.withDefaults({ orgId: 'o', appId: 'a', authCollection: 'members' }).auth.requestPasswordReset('x@y.test');
    expect(seen[0]!.url.pathname).toBe('/api/platform/orgs/o/apps/a/auth/members/request-password-reset');
  });
});
