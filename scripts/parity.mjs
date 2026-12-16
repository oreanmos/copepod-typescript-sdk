#!/usr/bin/env node
// Parity report for the TypeScript SDK (run `npm run build` first).
//
//   node scripts/parity.mjs [--rust ../copepod-rust-sdk] [--dart ../copepod-dart-sdk]
//                           [--openapi ../copepod/openapi/copepod-platform.surface.json] [--json]
//
// 1. Method names: every public Rust client method (snake_case -> camelCase)
//    and every public Dart API method must exist on some TypeScript class.
// 2. Routes: every SDK method is called with placeholder arguments against a
//    recording fetch; each request is matched to an operation of the server's
//    surface OpenAPI. Operations that no TypeScript method reaches are listed,
//    marked with whether the Rust SDK's source names the same route.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const rustDir = path.resolve(root, opt('rust', '../copepod-rust-sdk'));
const dartDir = path.resolve(root, opt('dart', '../copepod-dart-sdk'));
const openapiPath = path.resolve(root, opt('openapi', '../copepod-staging/openapi/copepod-platform.surface.json'));
const asJson = args.includes('--json');

const walk = (dir, ext) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p, ext) : p.endsWith(ext) ? [p] : [];
      })
    : [];
const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

// --------------------------------------------------------------- TypeScript

const sdk = await import(pathToFileURL(path.join(root, 'dist/index.js')).href);
const testing = await import(pathToFileURL(path.join(root, 'dist/testing/index.js')).href);
const tsNames = new Set();
for (const mod of [sdk, testing]) {
  for (const v of Object.values(mod)) {
    if (v && typeof v === 'object') for (const n of Object.keys(v)) tsNames.add(n);
    if (typeof v !== 'function') continue;
    for (const n of Object.getOwnPropertyNames(v.prototype ?? {})) tsNames.add(n);
    for (const n of Object.getOwnPropertyNames(v)) tsNames.add(n);
    tsNames.add(v.name);
  }
  for (const k of Object.keys(mod)) tsNames.add(k);
}

// --------------------------------------------------------------- Rust names

function rustMethods() {
  const out = new Map();
  for (const f of walk(path.join(rustDir, 'src'), '.rs')) {
    const text = fs.readFileSync(f, 'utf8');
    // only inherent impls on client-like types (not trait impls, not tests)
    const body = text.split(/\n#\[cfg\(test\)\]/)[0];
    for (const m of body.matchAll(/^\s{4}pub (?:async )?fn ([a-z_][a-z0-9_]*)\s*[<(]/gm)) {
      out.set(m[1], path.relative(rustDir, f).replace(/\\/g, '/'));
    }
  }
  return out;
}

// Rust names that are Rust-only idioms (builders, conversions, Drop helpers).
const RUST_IDIOMS = new Set(['new', 'builder', 'build', 'with_http_client', 'into_inner', 'as_str', 'from_str', 'default']);

// Where the TypeScript name differs. Each entry is checked: the TS name must exist.
const RUST_ALIASES = {
  // model helpers become free functions (src/models/*.ts)
  adhoc: 'decideAdHoc', choice: 'decideChoice', task: 'decideTask', grant: 'grantDonationConsent', revoke: 'revokeDonationConsent',
  with_subject_ref: 'decideOutcome', confirmed: 'removeRaftMemberConfirmed', temporary_two_voter_repair: 'removeRaftMemberTwoVoterRepair',
  voter_ids: 'raftVoterIds', whole_space: 'wholeSpaceScope', record: 'recordScope', with_scope: 'apiKeyCreate',
  to_query_string: 'imageTransformQuery', validate: 'createLead', custom: 'trackEvents',
  // error accessors
  api_details: 'details', raft_retry_after: 'raftRetryAfterMs',
  // client configuration and session (constructor options and session accessors)
  api_key: 'hasApiKey', auto_refresh: 'refreshSession', base_url: 'baseUrl', http_client: 'send', token: 'currentSession',
  refresh_token: 'currentSession', token_store: 'getSession', with_token: 'adoptAuthResponse', org_id: 'orgId', app_id: 'appId',
};
const DART_ALIASES = {
  // the Dart client's transport primitives
  requestJson: 'json', requestValue: 'json', requestRaw: 'send', requestStream: 'send', requestMultipart: 'send', resolve: 'url',
  delayFor: 'retryPolicy', close: 'clearSession', scoped: 'app', adopt: 'adoptSession',
  // API methods with the Rust SDK's names in TypeScript
  listAdminProducts: 'listProducts', updateProductWith: 'updateProduct', productPurchases: 'myProductPurchases',
  productPurchase: 'myProductPurchase', raftRetryAfter: 'raftRetryAfterMs', report: 'reportErrors', submitLead: 'createLead',
  updateAppBillingSettingsWith: 'updateAppBillingSettings', withScope: 'apiKeyCreate',
  // request-type serialisers: TS bodies are plain objects
  toJson: null, toQuery: null, toString: null, parse: null,
};

// --------------------------------------------------------------- Dart names

function dartMethods() {
  const out = new Map();
  const files = [...walk(path.join(dartDir, 'lib/src/api'), '.dart'), path.join(dartDir, 'lib/src/auth.dart'), path.join(dartDir, 'lib/src/records.dart'), path.join(dartDir, 'lib/src/client.dart')];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    const text = fs.readFileSync(f, 'utf8');
    const re = /^ {2}(?:static )?(?:Future|Stream|void|bool|int|String|Uri|[A-Z][A-Za-z0-9]*)(?:<[^;{=]*?>)?\??\s+([a-z][A-Za-z0-9]*)\s*(?:<[^>]*>)?\(/gm;
    for (const m of text.matchAll(re)) out.set(m[1], path.relative(dartDir, f).replace(/\\/g, '/'));
    // getters that do requests are rare; skip
  }
  return out;
}

// --------------------------------------------------------------- routes

function loadOperations() {
  if (!fs.existsSync(openapiPath)) return null;
  const spec = JSON.parse(fs.readFileSync(openapiPath, 'utf8'));
  const ops = [];
  for (const [p, item] of Object.entries(spec.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'head']) {
      if (!item[method]) continue;
      const rx = new RegExp(`^${p.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{[^}]+\\?\}/g, '[^/]+')}/?$`);
      ops.push({ method: method.toUpperCase(), path: p, rx, tag: item[method].tags?.[0] ?? '', reached: [] });
    }
  }
  return ops;
}

function rustRouteText() {
  const all = walk(path.join(rustDir, 'src'), '.rs').map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  return all.replace(/\{[a-z_]*\}/g, '{}');
}

const placeholderString = 'id_1';
const strProxy = () => new Proxy({}, { get: (_t, k) => (typeof k === 'string' && k !== 'toJSON' && k !== 'then' ? placeholderString : undefined) });
const arrProxy = () => new Proxy({}, { get: (_t, k) => (typeof k === 'string' && k !== 'toJSON' && k !== 'then' ? [placeholderString] : undefined) });
const alternatives = [
  () => placeholderString,
  () => ({}),
  strProxy,
  arrProxy,
  () => [placeholderString],
  () => 'user@example.test',
  () => 'https://example.test/x',
  () => 'image/png',
  () => 1,
  () => true,
  () => new Uint8Array([1]),
];

async function exerciseAll() {
  const seen = [];
  let current = null;
  const fetch = async (input, init) => {
    const req = new Request(input, init);
    seen.push({ method: req.method, url: new URL(req.url), via: current });
    return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const make = (extra = {}) =>
    new sdk.CopepodClient({ baseUrl: 'https://copepod.test/', fetch, orgId: 'o', appId: 'a', retry: { maxAttempts: 1 }, ...extra });
  const clients = [make({ token: 't' }), make({ apiKey: 'k' })];
  const unreached = [];
  let methods = 0;
  for (const client of clients) {
    for (const name of Object.getOwnPropertyNames(sdk.CopepodClient.prototype)) {
      const d = Object.getOwnPropertyDescriptor(sdk.CopepodClient.prototype, name);
      if (!d?.get || ['currentSession', 'hasApiKey'].includes(name)) continue;
      const api = client[name];
      if (!api || typeof api !== 'object') continue;
      for (const m of Object.getOwnPropertyNames(Object.getPrototypeOf(api))) {
        const fn = api[m];
        if (m === 'constructor' || typeof fn !== 'function') continue;
        if (client === clients[0]) methods++;
        current = `${name}.${m}`;
        const n = Math.max(fn.length, 1);
        const picks = new Array(n).fill(0);
        const before = seen.length;
        const tryOnce = async () => {
          try {
            const r = fn.apply(api, picks.map((p) => alternatives[p]()));
            const v = r && typeof r.then === 'function' ? await r : r;
            if (v && typeof v[Symbol.asyncIterator] === 'function') v.close?.();
          } catch {
            /* refused or decode trouble: what matters is the request */
          }
          return seen.length > before;
        };
        let ok = await tryOnce();
        for (let i = n - 1; i >= 0 && !ok; i--) {
          for (let a = 1; a < alternatives.length && !ok; a++) {
            picks[i] = a;
            ok = await tryOnce();
          }
          if (!ok) picks[i] = 0;
        }
        if (!ok && client === clients[1]) unreached.push(current);
      }
    }
  }
  return { seen, methods, unreached };
}

// --------------------------------------------------------------- report

const rust = rustMethods();
const dart = dartMethods();
// instance fields (baseUrl, orgId, details...) live on instances, not prototypes
for (const inst of [
  new sdk.CopepodClient({ baseUrl: 'https://copepod.test/', orgId: 'o', appId: 'a' }),
  new sdk.CopepodError({ kind: 'api', message: 'x', status: 400 }),
]) {
  for (const n of Object.keys(inst)) tsNames.add(n);
}
const covered = (n, aliases) => {
  if (!(n in aliases)) return false;
  const to = aliases[n];
  if (to !== null && !tsNames.has(to)) throw new Error(`alias ${n} -> ${to}: ${to} does not exist in the TypeScript SDK`);
  return true;
};
const rustMissing = [...rust.keys()].filter((n) => !RUST_IDIOMS.has(n) && !tsNames.has(camel(n)) && !tsNames.has(n) && !covered(n, RUST_ALIASES)).sort();
const dartMissing = [...dart.keys()].filter((n) => !tsNames.has(n) && !covered(n, DART_ALIASES)).sort();

const ops = loadOperations();
const { seen, methods, unreached } = await exerciseAll();
let unmatchedRequests = [];
if (ops) {
  for (const s of seen) {
    const hits = ops.filter((o) => o.method === s.method && o.rx.test(s.url.pathname));
    for (const op of hits) op.reached.push(s.via);
    if (!hits.length) unmatchedRequests.push(`${s.method} ${s.url.pathname} (${s.via})`);
  }
}
unmatchedRequests = [...new Set(unmatchedRequests)].sort();
const rustText = ops ? rustRouteText() : '';
const uncovered = ops
  ? ops
      .filter((o) => o.reached.length === 0)
      .map((o) => {
        const needle = o.path.replace(/^\//, '').replace(/\{[^}]+\}/g, '{}');
        return { op: `${o.method} ${o.path}`, tag: o.tag, inRust: rustText.includes(needle) };
      })
  : [];

const report = {
  typescript: { methods, names: tsNames.size },
  rust: { methods: rust.size, missingInTs: rustMissing },
  dart: { methods: dart.size, missingInTs: dartMissing },
  openapi: ops
    ? {
        operations: ops.length,
        reached: ops.filter((o) => o.reached.length).length,
        uncoveredInRustToo: uncovered.filter((u) => !u.inRust).length,
        uncoveredButInRust: uncovered.filter((u) => u.inRust),
        uncovered,
      }
    : 'not found',
  requestsWithNoOperation: unmatchedRequests,
  methodsThatSentNothing: [...new Set(unreached)].sort(),
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`TypeScript: ${methods} API methods`);
  console.log(`Rust: ${rust.size} public methods; missing in TS: ${rustMissing.length}${rustMissing.length ? `\n  ${rustMissing.map((n) => `${n} (${rust.get(n)})`).join('\n  ')}` : ''}`);
  console.log(`Dart: ${dart.size} public methods; missing in TS: ${dartMissing.length}${dartMissing.length ? `\n  ${dartMissing.map((n) => `${n} (${dart.get(n)})`).join('\n  ')}` : ''}`);
  if (ops) {
    console.log(`OpenAPI: ${report.openapi.reached} of ${ops.length} operations reached`);
    console.log(`  not reached and not in the Rust SDK either: ${report.openapi.uncoveredInRustToo}`);
    console.log(`  not reached but named in the Rust SDK: ${report.openapi.uncoveredButInRust.length}`);
    for (const u of report.openapi.uncoveredButInRust) console.log(`    ${u.op}`);
  } else {
    console.log(`OpenAPI surface not found at ${openapiPath}`);
  }
  console.log(`Requests matching no OpenAPI operation: ${unmatchedRequests.length}`);
  for (const r of unmatchedRequests) console.log(`  ${r}`);
  console.log(`Methods that sent no request with placeholders: ${report.methodsThatSentNothing.length}`);
  for (const r of report.methodsThatSentNothing) console.log(`  ${r}`);
}
