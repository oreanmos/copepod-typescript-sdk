// Client-side argument checks shared by several API areas, as the private
// validators of copepod-rust-sdk. Each throws `CopepodError` (kind
// `invalid_argument`) before any request is sent.
import { CopepodError } from './errors.js';
import { validateSegment } from './path.js';

/** UTF-8 byte length (Rust's `str::len`). */
export function byteLen(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function invalid(message: string): CopepodError {
  return CopepodError.invalidArgument(message);
}

const MAX_RESOURCE_ID_BYTES = 128;

/** One path segment of 1-128 ASCII letters, digits, `-` or `_` (email, analytics, owner audience). */
export function validateResourceId(label: string, value: string): void {
  validateSegment(label, value);
  if (!(byteLen(value) >= 1 && byteLen(value) <= MAX_RESOURCE_ID_BYTES && /^[A-Za-z0-9_-]+$/.test(value))) {
    throw invalid(`${label} must contain 1-${MAX_RESOURCE_ID_BYTES} ASCII letters, digits, hyphens, or underscores`);
  }
}

/** Organisation and app id as {@link validateResourceId}. */
export function validateAppScope(orgId: string, appId: string): void {
  validateResourceId('organization ID', orgId);
  validateResourceId('application ID', appId);
}

/** An `Idempotency-Key` of the billing, credit-pack, product and storage-pack routes: 1-160 of `A-Za-z0-9._:-`. */
export function validateIdempotencyKey(key: string): void {
  if (!/^[A-Za-z0-9._:-]{1,160}$/.test(key)) {
    throw invalid("Idempotency key must be 1–160 ASCII letters, digits, '.', ':', '_' or '-'");
  }
}

/** The `Idempotency-Key` of transactional email: 1-128 visible ASCII characters. */
export function validateEmailIdempotencyKey(key: string): void {
  if (!/^[\x21-\x7e]{1,128}$/.test(key)) {
    throw invalid('idempotency key must contain 1-128 visible ASCII characters');
  }
}

/** An id that also travels in a header (`X-Space-Id`): one path segment, ASCII, no whitespace. */
export function validateId(what: string, value: string): void {
  validateSegment(what, value);
  if (/[^\x00-\x7f]|\s/.test(value)) {
    throw invalid(`${what} must be ASCII without whitespace`);
  }
}

/** A plausible email address: one `@`, a dotted domain, no whitespace. */
export function looksLikeEmailAddress(value: string): boolean {
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return !!local && !!domain && !/\s/.test(value) && !domain.startsWith('.') && !domain.endsWith('.') && domain.includes('.');
}

/**
 * The server's locale shape: lower-cased, `_` read as `-`, a 2-3 letter
 * language and at most one 2-8 character alphanumeric region, at most 35
 * characters.
 */
export function validateLocale(locale: string): void {
  const norm = locale.toLowerCase().replace(/_/g, '-');
  const dash = norm.indexOf('-');
  const language = dash < 0 ? norm : norm.slice(0, dash);
  const region = dash < 0 ? null : norm.slice(dash + 1);
  const languageOk = /^[a-z]{2,3}$/.test(language);
  const regionOk = region === null || /^[a-z0-9]{2,8}$/.test(region);
  if (!(byteLen(norm) <= 35 && languageOk && regionOk)) {
    throw invalid(`invalid locale: ${locale}`);
  }
}
