// Sessions and where they are kept: `TokenPair`/`TokenStore` in the Rust SDK,
// `SessionTokens`/`TokenStore` in the Dart SDK.

/**
 * Whose session this is, which decides the refresh route:
 * `platform` refreshes at `api/platform/auth/refresh`; an app user at
 * `api/platform/orgs/{org}/apps/{app}/auth/{collection}/auth-refresh`.
 */
export type SessionScope =
  | { kind: 'platform' }
  | { kind: 'app'; orgId: string; appId: string; collection: string };

/** An access token with its refresh token. */
export interface Session {
  token: string;
  /** Empty or absent when the session cannot be refreshed. */
  refreshToken?: string | null;
  /** Epoch milliseconds when the access token expires, when known. */
  expiresAt?: number | null;
  scope: SessionScope;
}

/**
 * Where the client keeps its session between page loads or process restarts.
 * The client reads it once, before its first authenticated request, and writes
 * every new session (sign-in, refresh) and clears it on sign-out.
 */
export interface TokenStore {
  get(): Session | null | Promise<Session | null>;
  set(session: Session): void | Promise<void>;
  clear(): void | Promise<void>;
}

/** Keeps the session in memory only (the default). */
export class InMemoryTokenStore implements TokenStore {
  private session: Session | null;
  constructor(initial: Session | null = null) {
    this.session = initial;
  }
  get(): Session | null {
    return this.session;
  }
  set(session: Session): void {
    this.session = session;
  }
  clear(): void {
    this.session = null;
  }
}

/** The part of the Web Storage API the store uses (`localStorage`, `sessionStorage`). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Keeps an app-user session in `localStorage` or `sessionStorage`, for
 * browser apps that should stay signed in across reloads. Anything that runs
 * script on the page can read it; prefer an HTTP-only cookie set by a server
 * route when that matters more than simplicity.
 */
export class WebStorageTokenStore implements TokenStore {
  constructor(
    private readonly storage: StorageLike,
    private readonly key = 'copepod.session',
  ) {}
  get(): Session | null {
    try {
      const raw = this.storage.getItem(this.key);
      if (!raw) return null;
      const s = JSON.parse(raw) as Session;
      return typeof s?.token === 'string' && s.token && s.scope ? s : null;
    } catch {
      return null;
    }
  }
  set(session: Session): void {
    this.storage.setItem(this.key, JSON.stringify(session));
  }
  clear(): void {
    this.storage.removeItem(this.key);
  }
}

/** Seconds before expiry at which a session is refreshed before use (as the Rust SDK). */
export const REFRESH_MARGIN_MS = 60_000;

/** True when the session expires within {@link REFRESH_MARGIN_MS}. */
export function needsRefresh(session: Session | null, now: number): boolean {
  return !!session && typeof session.expiresAt === 'number' && now >= session.expiresAt - REFRESH_MARGIN_MS;
}

/** True when the session's token has expired. A session without `expiresAt` never expires here. */
export function isExpired(session: Session | null, now: number): boolean {
  if (!session) return true;
  return typeof session.expiresAt === 'number' && now >= session.expiresAt;
}

/** `expiresAt` from an `expires_in` (seconds) of an auth answer, or from the JWT's `exp`. */
export function expiryOf(token: string, expiresIn: unknown, now: number): number | null {
  if (typeof expiresIn === 'number' && expiresIn > 0) return now + expiresIn * 1000;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=')));
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}
