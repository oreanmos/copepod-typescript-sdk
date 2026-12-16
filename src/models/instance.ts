// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * Explicit instance-wide administrator assignment.
 */
export interface InstanceAdministrator {
  user_id: string;
  email: string;
  name: string;
  role: string;
  created: string;
  updated: string;
}

/**
 * List response for explicit instance administrators.
 */
export interface InstanceAdministratorsResponse {
  items: InstanceAdministrator[];
}

/**
 * Grant or change an explicit instance role.
 */
export interface SetInstanceRoleRequest {
  role: string;
  reason: string;
}

/**
 * Revoke an explicit instance role.
 */
export interface RevokeInstanceRoleRequest {
  reason: string;
}

/**
 * Result of granting or changing an instance role.
 */
export interface InstanceRoleResponse {
  user_id: string;
  role: string;
}

/**
 * Result of revoking an instance role.
 */
export interface RevokeInstanceRoleResponse {
  user_id: string;
  revoked: boolean;
}

/**
 * Break-glass request to promote an existing active user to instance owner.
 */
export interface RecoverInstanceOwnerRequest {
  user_id: string;
  reason: string;
}

/**
 * Result of a break-glass owner recovery.
 */
export interface RecoverInstanceOwnerResponse {
  user_id: string;
  role: string;
  recovered: boolean;
}

/**
 * Durable progress for an envelope-encryption root-key rotation.
 */
export interface SecretKeyRotationState {
  from_fingerprint: string;
  to_fingerprint: string;
  status: string;
  rotated_values: number;
  verified_values: number;
  started_by?: string | null;
  started: string;
  updated: string;
  completed?: string | null;
}

/**
 * Request a staged root-key rotation action.
 */
export interface RotateSecretsRequest {
  action: string;
  confirm_fingerprint: string;
}

/**
 * Current root-key rotation state.
 */
export interface SecretRotationStatusResponse {
  primary_fingerprint: string;
  previous_configured: boolean;
  safe_to_remove_previous: boolean;
  rotation?: SecretKeyRotationState | null;
}

/**
 * Result of rotating or retiring a root key.
 */
export interface SecretRotationResponse {
  rotation: SecretKeyRotationState;
  primary_fingerprint: string;
  safe_to_remove_previous: boolean;
}
