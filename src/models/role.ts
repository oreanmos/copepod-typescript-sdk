// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * An application role.
 */
export interface AppRole {
  id: string;
  name: string;
  description?: string | null;
  app_id: string;
  created: string;
  updated: string;
}

/**
 * A user-role assignment.
 */
export interface UserRole {
  user_id: string;
  role_id: string;
  role_name?: string | null;
  created: string;
}

/**
 * The answer of giving a user a role.
 */
export interface RoleAssigned {
  assigned: boolean;
}

/**
 * An action entry (permission).
 */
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

/**
 * Mapping of an action to a role.
 */
export interface ActionRoleMapping {
  action_key: string;
  role_id: string;
  allowed: boolean;
}
