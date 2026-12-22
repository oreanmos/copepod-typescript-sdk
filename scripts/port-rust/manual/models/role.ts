// @type ActionEntry
/**
 * An action entry (permission).
 */
export interface ActionEntry {
  action_key?: string;
  /** The same as `action_key`, under the name the Rust SDK uses. */
  key: string;
  name?: string | null;
  description?: string | null;
  handler_group?: string | null;
  /** The same as `handler_group`, under the name the Rust SDK uses. */
  group?: string | null;
}
