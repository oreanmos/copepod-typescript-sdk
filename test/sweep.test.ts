// Calls every method of every API area with placeholder arguments against a
// fake transport. Each call must either send a request under /api/ (or
// /health, /.well-known) or refuse with a CopepodError; no request may
// build a path with "undefined" or "[object Object]" or send both credentials.
// A placeholder string where TypeScript demands an object can make a method
// fail with a TypeError before any request; those count as skips, capped.
import { describe, expect, it } from 'vitest';
import { CopepodClient, CopepodError } from '../src/index.js';
import { mockFetch } from './helpers.js';

const SAFE_ID = 'id_1';

function areas(c: CopepodClient): [string, object][] {
  const out: [string, object][] = [];
  for (const name of Object.getOwnPropertyNames(CopepodClient.prototype)) {
    const d = Object.getOwnPropertyDescriptor(CopepodClient.prototype, name);
    if (!d?.get || ['auth', 'currentSession', 'hasApiKey'].includes(name)) continue;
    const v = (c as unknown as Record<string, unknown>)[name];
    if (v && typeof v === 'object') out.push([name, v]);
  }
  return out;
}

describe('every generated method', () => {
  it('sends a well-formed request or refuses cleanly', async () => {
    const m = mockFetch(
      () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    const c = new CopepodClient({ baseUrl: 'https://copepod.test/', fetch: m.fetch, token: 't', apiKey: 'k', orgId: 'o', appId: 'a' });
    const problems: string[] = [];
    const skipped: string[] = [];
    let methods = 0;
    let sent = 0;
    for (const [area, api] of areas(c)) {
      const proto = Object.getPrototypeOf(api) as object;
      for (const name of Object.getOwnPropertyNames(proto)) {
        if (name === 'constructor') continue;
        const fn = (api as Record<string, unknown>)[name];
        if (typeof fn !== 'function') continue;
        methods++;
        const before = m.seen.length;
        const args = Array.from({ length: Math.max(fn.length, 1) }, () => SAFE_ID);
        try {
          const r = (fn as (...a: unknown[]) => unknown).apply(api, args);
          if (r && typeof (r as Promise<unknown>).then === 'function') {
            const v = await r;
            if (v && typeof (v as AsyncIterable<unknown>)[Symbol.asyncIterator] === 'function') {
              (v as { close?: () => void }).close?.();
            }
          }
        } catch (e) {
          if (e instanceof TypeError) skipped.push(`${area}.${name}`);
          else if (!(e instanceof CopepodError)) problems.push(`${area}.${name}: ${(e as Error)?.name}: ${(e as Error)?.message}`);
        }
        for (const s of m.seen.slice(before)) {
          sent++;
          const p = s.url.pathname;
          if (!/^\/(api\/|health|\.well-known\/)/.test(p) || /undefined|object%20Object|\[object/.test(s.url.href)) {
            problems.push(`${area}.${name}: bad URL ${s.url.href}`);
          }
          if (s.headers.get('authorization') && s.headers.get('x-api-key')) problems.push(`${area}.${name}: sent both credentials`);
        }
      }
    }
    expect(problems).toEqual([]);
    expect(skipped.length).toBeLessThan(35);
    expect(methods).toBeGreaterThan(450);
    expect(sent).toBeGreaterThan(300);
  });
});
