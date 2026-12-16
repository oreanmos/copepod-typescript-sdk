// Generated from copepod-rust-sdk src/api/instance_administration.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/instance_administration.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { InstanceAdministratorsResponse, InstanceRoleResponse, RecoverInstanceOwnerRequest, RecoverInstanceOwnerResponse, RevokeInstanceRoleRequest, RevokeInstanceRoleResponse, SetInstanceRoleRequest } from '../models/index.js';

export class InstanceAdministrationApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List explicit instance-wide administrators.
   */
  async listInstanceAdministrators(): Promise<InstanceAdministratorsResponse> {
    return this.c.get('api/platform/instance-administrators');
  }

  /**
   * Grant or change an explicit instance-wide role.
   */
  async setInstanceRole(userId: string, request: SetInstanceRoleRequest): Promise<InstanceRoleResponse> {
    return this.c.put(`api/platform/instance-administrators/${seg('user_id', userId)}`, request);
  }

  /**
   * Revoke an explicit instance-wide role.
   */
  async revokeInstanceRole(userId: string, request: RevokeInstanceRoleRequest): Promise<RevokeInstanceRoleResponse> {
    return this.c.deleteWithBody(`api/platform/instance-administrators/${seg('user_id', userId)}`, request);
  }

  /**
   * Use the orchestrator-provided recovery token to restore an owner.
   *
   * This route deliberately does not use session authentication. Rotate or
   * remove the token immediately after successful incident recovery.
   */
  async recoverInstanceOwner(recoveryToken: string, request: RecoverInstanceOwnerRequest): Promise<RecoverInstanceOwnerResponse> {
    return this.c.json({
      method: 'POST',
      path: 'api/platform/auth/admin-recovery',
      auth: 'none',
      headers: { 'x-copepod-admin-recovery-token': recoveryToken },
      json: request,
    });
  }
}
