// The one way a caller-supplied value enters a request path or query, as in
// copepod-rust-sdk src/api/path.rs.
//
// Every id the SDK puts into a URL path (org id, app id, collection, record
// id, filenames, ...) must be one plain path segment. A value that is not
// (`..`, `a/b`, `..\..\x`, `%2e%2e`, `a?b`) is refused before any request is
// built: left alone, URL resolution could take it outside the intended route
// and reach another endpoint with the caller's credentials.
import { CopepodError } from './errors.js';

const FORBIDDEN = /[/\\?#%]/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

/**
 * Refuse a value that is not one plain path segment: empty, `.` or `..`, or
 * holding `/`, `\`, `?`, `#`, `%` or a control character. Whitespace inside
 * a value and non-ASCII are allowed (they are percent-encoded); a blank value
 * and leading or trailing whitespace are refused.
 */
export function validateSegment(name: string, value: string): void {
  if (
    typeof value !== 'string' ||
    value.trim() === '' ||
    value !== value.trim() ||
    value === '.' ||
    value === '..' ||
    FORBIDDEN.test(value) ||
    CONTROL.test(value)
  ) {
    throw CopepodError.invalidArgument(
      `${name} must be a non-empty single path segment: not \`.\` or \`..\`, with no \`/\`, \`\\\`, \`?\`, \`#\`, \`%\` or control character`,
    );
  }
}

/**
 * {@link validateSegment} plus no whitespace anywhere: the rule of the
 * products, credit-pack and storage-pack routes. Non-ASCII is allowed.
 */
export function validateSegmentNoSpace(name: string, value: string): void {
  validateSegment(name, value);
  if (/\s/u.test(value)) {
    throw CopepodError.invalidArgument(`${name} must not contain whitespace`);
  }
}

/** {@link validateSegment}, then percent-encode the value for the path. */
export function seg(name: string, value: string): string {
  validateSegment(name, value);
  return encodeURIComponent(value);
}

/**
 * Percent-encode a free-form key as ONE path segment: every byte but
 * `A-Za-z0-9-._~` becomes `%XX` (so `/`, `\`, `?`, `#` and `%` itself cannot
 * change the route). Empty, `.` and `..` are refused.
 */
export function encodeSegment(name: string, value: string): string {
  if (value === '' || value === '.' || value === '..') {
    throw CopepodError.invalidArgument(`${name} must not be empty, \`.\` or \`..\``);
  }
  let out = '';
  for (const b of new TextEncoder().encode(value)) {
    const c = String.fromCharCode(b);
    out += /[A-Za-z0-9\-._~]/.test(c) ? c : `%${b.toString(16).toUpperCase().padStart(2, '0')}`;
  }
  return out;
}

/**
 * A multi-segment key (`app/posts/rec/file.jpg`): every part is checked with
 * {@link validateSegment} and encoded; the `/` separators stay.
 */
export function segPath(name: string, value: string): string {
  return value
    .split('/')
    .map((part) => seg(name, part))
    .join('/');
}

/** A query parameter value. `undefined` and `null` are left out. */
export type QueryValue = string | number | boolean | null | undefined;

/** Query parameters, as ordered pairs (a name may repeat) or an object. */
export type QueryParams = ReadonlyArray<readonly [string, QueryValue]> | Readonly<Record<string, QueryValue>>;

/** Append encoded query parameters to a path. */
export function withQuery(path: string, params: QueryParams): string {
  const pairs: ReadonlyArray<readonly [string, QueryValue]> = Array.isArray(params)
    ? (params as ReadonlyArray<readonly [string, QueryValue]>)
    : Object.entries(params as Readonly<Record<string, QueryValue>>);
  const usable = pairs.filter(([, v]) => v !== undefined && v !== null) as [string, string | number | boolean][];
  if (usable.length === 0) return path;
  const search = new URLSearchParams(usable.map(([k, v]) => [k, String(v)]));
  return `${path}${path.includes('?') ? '&' : '?'}${search.toString()}`;
}
