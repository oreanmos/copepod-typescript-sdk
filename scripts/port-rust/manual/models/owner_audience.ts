// @append
/**
 * The value the server sends for an unlimited plan (`u64::MAX`). JSON numbers this large lose
 * precision in JavaScript, so compare with {@link isUnlimited}.
 */
export const OWNER_AUDIENCE_UNLIMITED = 18446744073709551615;

/** Whether a limit is the server's "unlimited" value. */
export function isUnlimited(limit: number): boolean {
  return limit >= Number.MAX_SAFE_INTEGER;
}
