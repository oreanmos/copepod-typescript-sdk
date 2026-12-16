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
 * An action entry (permission).
 */
export interface ActionEntry {
  key: string;
  description?: string | null;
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
