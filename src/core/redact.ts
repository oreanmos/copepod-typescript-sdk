// Secrets in answers: the caller can read them, but JSON and `console.log` do not show them.
// Browser-safe: it only uses the well-known symbol Node's `util.inspect` looks for.

const INSPECT = Symbol.for('nodejs.util.inspect.custom');

/** What a secret is shown as. */
export const REDACTED = '[redacted]';

/**
 * Hide the named properties of `value` from `JSON.stringify`, `console.log` and
 * `util.inspect`, which show {@link REDACTED} instead. The properties stay readable as
 * `value.name`. A property that is absent, null or empty is not a secret and is left alone.
 * The Rust SDK's `Debug` and the Dart SDK's `toString` hide the same values.
 */
export function redactSecrets<T extends object>(value: T, names: readonly (keyof T & string)[]): T {
  const secret = names.filter((name) => typeof value[name] === 'string' && value[name] !== '');
  if (secret.length === 0) return value;
  const shown = (): Record<string, unknown> => {
    const copy: Record<string, unknown> = { ...(value as Record<string, unknown>) };
    for (const name of secret) copy[name] = REDACTED;
    return copy;
  };
  Object.defineProperty(value, 'toJSON', { value: shown, enumerable: false, configurable: true });
  Object.defineProperty(value, INSPECT, { value: shown, enumerable: false, configurable: true });
  return value;
}
