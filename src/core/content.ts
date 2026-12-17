// The rules the content routes share, as `src/content_access.rs` and the
// validators of `src/api/content*.rs` in the Rust SDK. The hand-ported content
// methods (scripts/port-rust/manual/content*.ts) use them.
import type { AuthKind, CopepodCore } from './client.js';
import { CopepodError } from './errors.js';
import { seg } from './path.js';
import { base } from './routes.js';

const TYPE_NAME = /^[a-z][a-z0-9_]{0,39}$/;
const MAX_PER_PAGE = 100;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i;

export function contentBase(orgId: string, appId: string): string {
  return `${base(orgId, appId)}/content`;
}

/** The path of a type on the admin routes; the name is checked as the server does. */
export function contentTypePath(orgId: string, appId: string, typeName: string): string {
  if (typeof typeName !== 'string' || !TYPE_NAME.test(typeName)) {
    throw CopepodError.invalidArgument("type_name must be 1 to 40 lowercase letters, digits or '_', starting with a letter");
  }
  return `${contentBase(orgId, appId)}/types/${typeName}`;
}

export function contentEntryPath(orgId: string, appId: string, entryId: string): string {
  return `${contentBase(orgId, appId)}/entries/${seg('entry_id', entryId)}`;
}

export function contentMediaPath(orgId: string, appId: string, mediaId: string): string {
  return `${contentBase(orgId, appId)}/media/${seg('media_id', mediaId)}`;
}

export function checkContentPerPage(perPage: number | null | undefined): void {
  if (perPage != null && perPage > MAX_PER_PAGE) {
    throw CopepodError.invalidArgument(`per_page must be at most ${MAX_PER_PAGE}`);
  }
}

/**
 * A scheduled time: RFC 3339 and at least one minute ahead. Answers it in UTC.
 * The 366-day limit is the server's: a client clock can be wrong.
 */
export function contentScheduleTime(at: string | null | undefined): string | undefined {
  if (at == null) return undefined;
  const ms = typeof at === 'string' && RFC3339.test(at) ? Date.parse(at) : Number.NaN;
  if (Number.isNaN(ms)) {
    throw CopepodError.invalidArgument('at must be an RFC 3339 time such as 2026-12-18T09:00:00Z');
  }
  if (ms < Date.now() + 60_000) throw CopepodError.invalidArgument('at must be at least one minute in the future');
  return new Date(ms).toISOString();
}

/** Whether a session other than an app user's is stored (reference §2). */
export async function hasDashboardSession(c: CopepodCore): Promise<boolean> {
  const session = await c.getSession();
  return session !== null && session.scope.kind !== 'app';
}

/**
 * How an admin content call authenticates: the dashboard session, else the API
 * key, never both. An app user's session is never sent: app users are visitors
 * to content. Neither: an `auth` error and nothing is sent.
 */
export async function contentAuth(c: CopepodCore): Promise<AuthKind> {
  if (await hasDashboardSession(c)) return 'default';
  if (c.hasApiKey) return 'apiKey';
  throw CopepodError.auth('Sign in or set an API key to manage content.');
}

/** As {@link contentAuth}, but with neither credential the request goes out bare. */
export async function deliveryAuth(c: CopepodCore): Promise<AuthKind> {
  if (await hasDashboardSession(c)) return 'default';
  return c.hasApiKey ? 'apiKey' : 'none';
}

/**
 * As {@link deliveryAuth} for a request that may carry a preview token. A token goes
 * only with a key or a dashboard session: without either the server cannot accept it,
 * and it would travel for nothing.
 */
export async function previewAuth(c: CopepodCore, token: string | null | undefined): Promise<AuthKind> {
  const auth = await deliveryAuth(c);
  if (token != null && auth === 'none') throw CopepodError.auth('A preview needs an API key or a dashboard sign-in.');
  return auth;
}
