import { CopepodClient, type CopepodClientOptions } from '../src/index.js';

export interface Seen {
  method: string;
  url: URL;
  headers: Headers;
  body: string | null;
  init: RequestInit | undefined;
}

export type Handler = (req: Seen, n: number) => Response | Promise<Response>;

export const BASE = 'https://copepod.test/';

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

/** A fetch that records every request and answers with `handler`. */
export function mockFetch(handler: Handler = () => json(200, {})) {
  const seen: Seen[] = [];
  const fetch = async (input: string, init?: RequestInit): Promise<Response> => {
    const req = new Request(input, init);
    const s: Seen = {
      method: req.method,
      url: new URL(req.url),
      headers: req.headers,
      body: req.body ? await req.text() : null,
      init,
    };
    seen.push(s);
    return handler(s, seen.length);
  };
  return { fetch, seen };
}

export function client(handler?: Handler, options: Partial<CopepodClientOptions> = {}) {
  const m = mockFetch(handler);
  const c = new CopepodClient({ baseUrl: BASE, fetch: m.fetch, retry: { baseDelayMs: 1, maxDelayMs: 2, jitter: 0 }, ...options });
  return { c, seen: m.seen };
}

/** A JWT with the given `exp` (seconds), unsigned: the client only reads it. */
export function jwt(exp: number): string {
  const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'none' })}.${b64({ exp, sub: 'u1' })}.sig`;
}
