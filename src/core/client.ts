// The transport every API class uses: base URL, credentials, session refresh,
// retries, timeouts and error mapping. It runs on anything with `fetch`:
// browsers, Node 18+, Deno, Bun and edge runtimes.
//
// Rust (src/client.rs) and Dart (lib/src/client.dart) are the references:
// - a session (bearer) or an API key, never both on one request;
// - a 401 refreshes the session once (single flight) and replays;
// - GET/HEAD and POSTs marked idempotent are retried on no answer, 429 and 5xx;
// - credentials never follow a redirect to another origin.
import { CopepodError } from './errors.js';
import type { JsonValue } from './json.js';
import { withQuery, type QueryParams } from './path.js';
import {
  expiryOf,
  InMemoryTokenStore,
  needsRefresh,
  type Session,
  type SessionScope,
  type TokenStore,
} from './session.js';
import { SDK_VERSION } from './version.js';

export type HttpMethod = 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** How one request authenticates. */
export type AuthKind =
  /** The session's bearer token; without a session, the API key (server mode); else nothing. */
  | 'default'
  /** Only the session's bearer token (nothing when there is no session). */
  | 'bearer'
  /** Only `X-API-Key` (plus `X-User-Id` when set); fails without an API key. */
  | 'apiKey'
  /** No credentials. */
  | 'none';

/** Retry behaviour for idempotent requests (GET, HEAD and POSTs marked idempotent). */
export interface RetryPolicy {
  /** Total attempts per request, including the first (minimum 1). Default 3. */
  maxAttempts?: number;
  /** Delay before the first retry, doubled per further attempt. Default 200 ms. */
  baseDelayMs?: number;
  /** Upper bound of the backoff. Default 5000 ms. */
  maxDelayMs?: number;
  /** Relative jitter, 0 to 1. Default 0.3. */
  jitter?: number;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface CopepodClientOptions {
  /** Base URL of the Copepod server, e.g. `https://copepod.example.com`. */
  baseUrl: string;
  /** An existing access token (platform or app user; see `sessionScope`). */
  token?: string;
  /** The refresh token belonging to `token`. */
  refreshToken?: string;
  /** Whose token `token` is; decides the refresh route. Default: platform. */
  sessionScope?: SessionScope;
  /**
   * An application API key, sent as `X-API-Key`. A secret: on the server only.
   * The client refuses one in a browser unless `dangerouslyAllowBrowser` is set.
   */
  apiKey?: string;
  /** Server mode: `X-User-Id` sent with API-key requests (user-sharded collections). */
  userId?: string;
  /** Allow an API key in a browser. Anyone who loads the page can read it. */
  dangerouslyAllowBrowser?: boolean;
  /** Default organisation id for `app()`, `org()` and scoped helpers. */
  orgId?: string;
  /** Default app id for `app()` and scoped helpers. */
  appId?: string;
  /** Default auth collection of app users. Default `users`. */
  authCollection?: string;
  /** Where the session lives between loads. Default: in memory. */
  tokenStore?: TokenStore;
  /** Told about every new session (sign-in, refresh) and `null` on sign-out. */
  onSessionChange?: (session: Session | null) => void;
  /** Refresh the session on a 401, and shortly before it expires. Default true. */
  autoRefresh?: boolean;
  /** Per-attempt timeout in ms (headers and body). Default 30000; `0` turns it off. */
  timeoutMs?: number;
  retry?: RetryPolicy;
  /** A `fetch` to use instead of the global one (tests, proxies, SvelteKit/Analog `fetch`). */
  fetch?: FetchLike;
  /** Extra headers sent with every request (never credentials). */
  headers?: Record<string, string>;
  /** Wall clock, for tests. */
  now?: () => number;
}

/** One request. Paths are relative to the base URL (`api/platform/...`). */
export interface RequestSpec {
  method: HttpMethod;
  path: string;
  query?: QueryParams;
  /** A JSON body. */
  json?: unknown;
  /** A raw body (bytes, Blob, FormData, string). */
  body?: BodyInit;
  /** Content type of a raw `body` (FormData sets its own). */
  contentType?: string;
  headers?: Record<string, string>;
  auth?: AuthKind;
  /** Overrides the client's `X-User-Id` for this request (API-key requests only). */
  userId?: string | null;
  /** Retry this request on no answer, 429 and 5xx even though it is not a GET. */
  idempotent?: boolean;
  /** Refresh and replay once on a 401. Default true. */
  allowRefresh?: boolean;
  signal?: AbortSignal;
  /** Overrides the client's timeout; `0` turns it off. */
  timeoutMs?: number;
  /** A streamed answer (SSE): the timeout covers only the wait for the headers. */
  stream?: boolean;
}

const isBrowser = (): boolean =>
  (typeof window !== 'undefined' && typeof (globalThis as { document?: unknown }).document !== 'undefined') ||
  (typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined' &&
    typeof (globalThis as { importScripts?: unknown }).importScripts === 'function');

/**
 * The transport and credential holder shared by every API class. Use
 * {@link CopepodClient} (which adds one getter per API area) unless you are
 * assembling a small browser bundle from single API classes.
 */
export class CopepodCore {
  readonly baseUrl: string;
  readonly orgId: string | undefined;
  readonly appId: string | undefined;
  readonly authCollection: string;
  readonly userId: string | undefined;
  protected readonly opts: CopepodClientOptions;
  private readonly apiKey: string | undefined;
  private readonly store: TokenStore;
  private session: Session | null = null;
  private loaded: Promise<void> | null = null;
  private generation = 0;
  private inflight: Promise<Session> | null = null;

  constructor(options: CopepodClientOptions, shared?: CopepodCore) {
    if (!options.baseUrl) throw CopepodError.invalidArgument('baseUrl is required');
    let base: URL;
    try {
      base = new URL(options.baseUrl);
    } catch {
      throw CopepodError.invalidArgument(`baseUrl is not a URL: ${options.baseUrl}`);
    }
    if (base.protocol !== 'https:' && base.protocol !== 'http:') {
      throw CopepodError.invalidArgument('baseUrl must be http or https');
    }
    this.baseUrl = base.href.endsWith('/') ? base.href : `${base.href}/`;
    if (options.apiKey !== undefined) {
      if (options.apiKey === '' || options.apiKey.trim() !== options.apiKey || /[\r\n]/.test(options.apiKey)) {
        throw CopepodError.invalidArgument('API key cannot be empty or contain surrounding whitespace');
      }
      if (isBrowser() && !options.dangerouslyAllowBrowser) {
        throw CopepodError.invalidArgument(
          'An API key is a server secret and must not be used in a browser. Call Copepod from a server route, or pass dangerouslyAllowBrowser: true if you really mean to publish the key.',
        );
      }
    }
    if (options.userId !== undefined && !isUserId(options.userId)) {
      throw CopepodError.invalidArgument('userId is not a Copepod user id (1-128 of A-Z a-z 0-9 _ -)');
    }
    this.opts = options;
    this.apiKey = options.apiKey;
    this.userId = options.userId;
    this.orgId = options.orgId;
    this.appId = options.appId;
    this.authCollection = options.authCollection ?? 'users';
    if (shared) {
      // A view of another client: same session and store.
      this.store = shared.store;
      this.shareFrom = shared;
    } else {
      this.store = options.tokenStore ?? new InMemoryTokenStore();
      if (options.token) {
        this.session = {
          token: options.token,
          refreshToken: options.refreshToken ?? null,
          expiresAt: expiryOf(options.token, undefined, this.now()),
          scope: options.sessionScope ?? { kind: 'platform' },
        };
        this.loaded = Promise.resolve(this.store.set(this.session)).catch(() => undefined);
      }
    }
  }

  /** Set on views made by `forUser` and `withDefaults`: they share the parent's session. */
  private readonly shareFrom: CopepodCore | undefined;

  private root(): CopepodCore {
    return this.shareFrom ? this.shareFrom.root() : this;
  }

  protected now(): number {
    return (this.opts.now ?? Date.now)();
  }

  // ---------------------------------------------------------------- session

  /** Wait for the stored session to be read. Requests do this themselves. */
  async ready(): Promise<void> {
    const r = this.root();
    if (!r.loaded) {
      const gen = r.generation;
      r.loaded = (async () => {
        try {
          const s = await r.store.get();
          if (s && typeof s.token === 'string' && s.token && r.generation === gen && !r.session) r.session = s;
        } catch {
          // A broken store must not break the client.
        }
      })();
    }
    await r.loaded;
  }

  /** The current session, if any. */
  async getSession(): Promise<Session | null> {
    await this.ready();
    return this.root().session;
  }

  /** The session as last known, without waiting for the store. */
  get currentSession(): Session | null {
    return this.root().session;
  }

  /** Adopt a session (after a sign-in, or one restored by the caller). */
  async setSession(session: Session): Promise<void> {
    const r = this.root();
    r.generation++;
    r.session = { ...session };
    r.loaded ??= Promise.resolve();
    await r.store.set(r.session);
    r.opts.onSessionChange?.(r.session);
  }

  /** Forget the session (sign-out on this device). */
  async clearSession(): Promise<void> {
    const r = this.root();
    r.generation++;
    r.session = null;
    r.loaded ??= Promise.resolve();
    await r.store.clear();
    r.opts.onSessionChange?.(null);
  }

  /** Store the tokens of an auth answer (`token`, `refresh_token`, `expires_in`) as the session. */
  async adoptAuthResponse(
    answer: { token: string; refresh_token?: string | null; expires_in?: number | null },
    scope: SessionScope,
  ): Promise<Session> {
    if (typeof answer?.token !== 'string' || answer.token === '') {
      throw new CopepodError({ kind: 'decode', message: 'The sign-in answer has no token' });
    }
    const session: Session = {
      token: answer.token,
      refreshToken: answer.refresh_token ?? null,
      expiresAt: expiryOf(answer.token, answer.expires_in, this.now()),
      scope,
    };
    await this.setSession(session);
    return session;
  }

  /** True when the client has an API key (server mode). */
  get hasApiKey(): boolean {
    return this.apiKey !== undefined;
  }

  /**
   * Refresh the session now (single flight across concurrent callers). Throws
   * `auth` when there is no session or no refresh token. A 401 or 403 from
   * the refresh route ends the session.
   */
  async refreshSession(): Promise<Session> {
    await this.ready();
    const r = this.root();
    const used = r.session;
    if (!used) throw CopepodError.auth('No token to refresh');
    return r.refreshFrom(used);
  }

  private async refreshFrom(used: Session): Promise<Session> {
    if (this.session && this.session.token !== used.token) return this.session; // someone else did
    if (!used.refreshToken) throw CopepodError.auth('No refresh token available');
    this.inflight ??= (async () => {
      try {
        const path =
          used.scope.kind === 'platform'
            ? 'api/platform/auth/refresh'
            : `api/platform/orgs/${encodeURIComponent(used.scope.orgId)}/apps/${encodeURIComponent(
                used.scope.appId,
              )}/auth/${encodeURIComponent(used.scope.collection)}/auth-refresh`;
        let answer: { token?: unknown; refresh_token?: unknown; expires_in?: unknown };
        try {
          answer = await this.json({
            method: 'POST',
            path,
            json: { refresh_token: used.refreshToken },
            auth: 'none',
            allowRefresh: false,
          });
        } catch (e) {
          if (e instanceof CopepodError && e.kind === 'api' && (e.status === 401 || e.status === 403)) {
            if (this.session?.token === used.token) await this.clearSession();
          }
          throw e;
        }
        if (typeof answer?.token !== 'string' || !answer.token) {
          throw CopepodError.auth('The refresh did not return a token');
        }
        const next: Session = {
          token: answer.token,
          refreshToken: typeof answer.refresh_token === 'string' && answer.refresh_token ? answer.refresh_token : used.refreshToken,
          expiresAt: expiryOf(answer.token, answer.expires_in, this.now()),
          scope: used.scope,
        };
        await this.setSession(next);
        return next;
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  // --------------------------------------------------------------- requests

  /** The absolute URL of a path (for links and redirects). */
  url(path: string, query?: QueryParams): string {
    const p = query ? withQuery(path, query) : path;
    return new URL(p.replace(/^\/+/, ''), this.baseUrl).href;
  }

  /**
   * Send a request and return the response. Non-2xx answers throw
   * {@link CopepodError} (kind `api`). The escape hatch for endpoints the SDK
   * does not model.
   */
  async send(spec: RequestSpec): Promise<Response> {
    const auth = spec.auth ?? 'default';
    if (auth !== 'none' && auth !== 'apiKey') await this.ready();
    const r = this.root();
    if (auth === 'apiKey' && this.apiKey === undefined) {
      throw CopepodError.auth('An API key is required for this operation');
    }
    // Proactive refresh, as the Rust client does before a request.
    if ((auth === 'default' || auth === 'bearer') && this.opts.autoRefresh !== false && r.session) {
      if (needsRefresh(r.session, this.now()) && r.session.refreshToken) {
        try {
          await r.refreshFrom(r.session);
        } catch (e) {
          if (!(e instanceof CopepodError) || e.kind !== 'api') throw e;
          // the request itself will answer 401 if the token is really dead
        }
      }
    }
    const policy = this.retryPolicy();
    const method = spec.method;
    const retryable = method === 'GET' || method === 'HEAD' || spec.idempotent === true;
    let attempt = 0;
    let replayed = false;
    for (;;) {
      const usedSession = auth === 'default' || auth === 'bearer' ? r.session : null;
      let response: Response | null = null;
      let failure: CopepodError | null = null;
      try {
        response = await this.attempt(spec, auth, usedSession);
      } catch (e) {
        if (e instanceof CopepodError && e.kind === 'network' && !spec.signal?.aborted) failure = e;
        else throw e;
      }
      if (
        response &&
        response.status === 401 &&
        !replayed &&
        spec.allowRefresh !== false &&
        this.opts.autoRefresh !== false &&
        usedSession &&
        usedSession.refreshToken
      ) {
        replayed = true;
        await response.body?.cancel().catch(() => undefined);
        // A refused refresh is reported as this request's error.
        await r.refreshFrom(usedSession);
        continue;
      }
      const status = response?.status;
      const again =
        retryable &&
        attempt + 1 < policy.maxAttempts &&
        (response === null || status === 429 || (status !== undefined && status >= 500 && status <= 599));
      if (again) {
        attempt++;
        const backoff = this.backoff(policy, attempt);
        const hint = response ? retryAfter(response) : null;
        await response?.body?.cancel().catch(() => undefined);
        const wait = hint !== null && hint > backoff && hint <= policy.maxDelayMs ? hint : backoff;
        await sleep(wait, spec.signal);
        continue;
      }
      if (failure) throw failure;
      const res = response as Response;
      if (res.status < 200 || res.status >= 300) {
        const text = await readText(res);
        throw CopepodError.fromResponse(res.status, text, res.headers);
      }
      return res;
    }
  }

  private retryPolicy(): Required<RetryPolicy> {
    const p = this.opts.retry ?? {};
    return {
      maxAttempts: Math.max(1, p.maxAttempts ?? 3),
      baseDelayMs: p.baseDelayMs ?? 200,
      maxDelayMs: p.maxDelayMs ?? 5000,
      jitter: Math.min(1, Math.max(0, p.jitter ?? 0.3)),
    };
  }

  private backoff(p: Required<RetryPolicy>, attempt: number): number {
    const raw = Math.min(p.baseDelayMs * 2 ** Math.max(0, attempt - 1), p.maxDelayMs);
    const factor = 1 + p.jitter * (Math.random() * 2 - 1);
    return Math.max(0, Math.round(raw * factor));
  }

  private async attempt(spec: RequestSpec, auth: AuthKind, session: Session | null): Promise<Response> {
    const fetchFn: FetchLike = this.opts.fetch ?? ((input, init) => globalThis.fetch(input, init));
    const headers = new Headers(this.opts.headers);
    headers.set('Accept', spec.headers?.Accept ?? spec.headers?.accept ?? 'application/json');
    for (const [k, v] of Object.entries(spec.headers ?? {})) headers.set(k, v);
    let body: BodyInit | undefined;
    if (spec.json !== undefined) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(spec.json);
    } else if (spec.body !== undefined) {
      body = spec.body;
      if (spec.contentType) headers.set('Content-Type', spec.contentType);
    }
    let credentialed = false;
    if (auth === 'apiKey' || (auth === 'default' && !session && this.apiKey !== undefined)) {
      headers.set('X-API-Key', this.apiKey as string);
      const userId = spec.userId === undefined ? this.userId : spec.userId;
      if (userId) headers.set('X-User-Id', userId);
      credentialed = true;
    } else if ((auth === 'default' || auth === 'bearer') && session) {
      headers.set('Authorization', `Bearer ${session.token}`);
      credentialed = true;
    }
    const url = this.url(spec.path, spec.query);
    const timeoutMs = spec.timeoutMs ?? this.opts.timeoutMs ?? 30_000;
    const controller = new AbortController();
    const onAbort = () => controller.abort(spec.signal?.reason);
    if (spec.signal) {
      if (spec.signal.aborted) controller.abort(spec.signal.reason);
      else spec.signal.addEventListener('abort', onAbort, { once: true });
    }
    let timedOut = false;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;
    // Outside browsers, credentials must not follow a redirect to another
    // origin; browsers already drop Authorization there and API keys are not
    // used in browsers. A preview token is a credential too, with or without
    // a key.
    const manual = (credentialed || headers.has('X-Content-Preview')) && !isBrowser();
    try {
      let target = url;
      let method: string = spec.method;
      let sendBody = body;
      for (let hops = 0; ; hops++) {
        const res = await fetchFn(target, {
          method,
          headers,
          body: sendBody,
          signal: controller.signal,
          redirect: manual ? 'manual' : 'follow',
        });
        if (!manual || res.status < 300 || res.status > 399 || res.status === 304) {
          if (!timer) return res;
          if (spec.stream) {
            clearTimeout(timer);
            return res;
          }
          return bodyWithTimeout(res, timer);
        }
        const location = res.headers.get('location');
        if (!location) return res;
        const next = new URL(location, target);
        const prev = new URL(target);
        if (next.origin !== prev.origin) {
          throw new CopepodError({
            kind: 'network',
            message: `Copepod redirected to another origin (${next.origin}); credentials are not sent there`,
          });
        }
        if (hops >= 10) throw new CopepodError({ kind: 'network', message: 'Too many redirects' });
        await res.body?.cancel().catch(() => undefined);
        if (res.status === 303 || ((res.status === 301 || res.status === 302) && method === 'POST')) {
          method = 'GET';
          sendBody = undefined;
          headers.delete('Content-Type');
        }
        target = next.href;
      }
    } catch (e) {
      if (timer) clearTimeout(timer);
      if (e instanceof CopepodError) throw e;
      if (spec.signal?.aborted) throw e;
      throw new CopepodError({
        kind: 'network',
        message: timedOut
          ? `Copepod did not answer within ${Math.round(timeoutMs / 1000)} s`
          : `Copepod could not be reached: ${(e as Error)?.message ?? String(e)}`,
        timedOut,
        cause: e,
      });
    } finally {
      spec.signal?.removeEventListener('abort', onAbort);
    }
  }

  /** Send a request and decode its JSON answer (`undefined` for an empty body). */
  async json<T = JsonValue>(spec: RequestSpec): Promise<T> {
    const res = await this.send(spec);
    const text = await readText(res);
    if (text === '') return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch (e) {
      throw new CopepodError({ kind: 'decode', message: `Copepod answered ${res.status} without JSON`, cause: e });
    }
  }

  /** Send a request and ignore its answer. */
  async empty(spec: RequestSpec): Promise<void> {
    const res = await this.send(spec);
    await res.body?.cancel().catch(() => undefined);
  }

  /** Send a request and return the answer's bytes. */
  async bytes(spec: RequestSpec): Promise<Uint8Array> {
    const res = await this.send(spec);
    return new Uint8Array(await res.arrayBuffer());
  }

  /** Send a request and return the answer as text. */
  async text(spec: RequestSpec): Promise<string> {
    const res = await this.send(spec);
    return readText(res);
  }

  // Shortcuts named as the Rust client's helpers.
  get<T = JsonValue>(path: string): Promise<T> {
    return this.json<T>({ method: 'GET', path });
  }
  getPublic<T = JsonValue>(path: string): Promise<T> {
    return this.json<T>({ method: 'GET', path, auth: 'none' });
  }
  post<T = JsonValue>(path: string, body: unknown): Promise<T> {
    return this.json<T>({ method: 'POST', path, json: body });
  }
  postPublic<T = JsonValue>(path: string, body: unknown): Promise<T> {
    return this.json<T>({ method: 'POST', path, json: body, auth: 'none' });
  }
  postEmpty(path: string, body: unknown): Promise<void> {
    return this.empty({ method: 'POST', path, json: body });
  }
  patch<T = JsonValue>(path: string, body: unknown): Promise<T> {
    return this.json<T>({ method: 'PATCH', path, json: body });
  }
  put<T = JsonValue>(path: string, body: unknown): Promise<T> {
    return this.json<T>({ method: 'PUT', path, json: body });
  }
  putEmpty(path: string, body: unknown): Promise<void> {
    return this.empty({ method: 'PUT', path, json: body });
  }
  delete(path: string): Promise<void> {
    return this.empty({ method: 'DELETE', path });
  }
  deleteWithBody<T = JsonValue>(path: string, body: unknown): Promise<T> {
    return this.json<T>({ method: 'DELETE', path, json: body });
  }

  /** The SDK version, as sent nowhere (no custom headers, so no CORS preflight changes). */
  static readonly version = SDK_VERSION;
}

/** Whether Copepod accepts `id` as `X-User-Id`. */
export function isUserId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(id);
}

async function readText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch (e) {
    throw new CopepodError({ kind: 'network', message: `Reading Copepod's answer failed: ${(e as Error)?.message}`, cause: e });
  }
}

function retryAfter(res: Response): number | null {
  const v = res.headers.get('retry-after');
  if (!v) return null;
  if (/^\d+$/.test(v.trim())) return Number(v.trim()) * 1000;
  const at = Date.parse(v);
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now());
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/** Keep the timeout running while the body is read; clear it once it is done. */
function bodyWithTimeout(res: Response, timer: ReturnType<typeof setTimeout>): Response {
  if (!res.body) {
    clearTimeout(timer);
    return res;
  }
  const reader = res.body.getReader();
  const stream = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          clearTimeout(timer);
          ctrl.close();
        } else ctrl.enqueue(value);
      } catch (e) {
        clearTimeout(timer);
        ctrl.error(e);
      }
    },
    cancel(reason) {
      clearTimeout(timer);
      return reader.cancel(reason);
    },
  });
  return new Response(stream, { status: res.status, statusText: res.statusText, headers: res.headers });
}
