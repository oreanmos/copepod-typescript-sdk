// Generated from copepod-rust-sdk src/api/managed_database_backups.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/managed_database_backups.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { ManagedDatabaseBackupDeleteResponse, ManagedDatabaseBackupsResponse, ManagedDatabaseRestoreJob, RestoreDatabaseBackupRequest, TriggerDatabaseBackupRequest, VolumeBackup } from '../models/index.js';

export class ManagedDatabaseBackupsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List backup artifacts and restore jobs for a managed database.
   */
  async listManagedDatabaseBackups(orgId: string, deploymentId: string): Promise<ManagedDatabaseBackupsResponse> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/databases/${seg('deployment_id', deploymentId)}/backups`);
  }

  /**
   * Queue a streamed backup to an enabled S3 or SFTP destination.
   */
  async triggerManagedDatabaseBackup(orgId: string, deploymentId: string, request: TriggerDatabaseBackupRequest): Promise<VolumeBackup> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/databases/${seg('deployment_id', deploymentId)}/backups`, request);
  }

  /**
   * Queue a checksum-verified restore with a distinct safety backup.
   */
  async restoreManagedDatabaseBackup(orgId: string, deploymentId: string, backupId: string, request: RestoreDatabaseBackupRequest): Promise<ManagedDatabaseRestoreJob> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/databases/${seg('deployment_id', deploymentId)}/backups/${seg('backup_id', backupId)}/restore`, request);
  }

  /**
   * Delete an unreferenced terminal backup and its remote artifact.
   */
  async deleteManagedDatabaseBackup(orgId: string, deploymentId: string, backupId: string): Promise<ManagedDatabaseBackupDeleteResponse> {
    return this.c.json({
      method: 'DELETE',
      path: `api/platform/orgs/${seg('org_id', orgId)}/databases/${seg('deployment_id', deploymentId)}/backups/${seg('backup_id', backupId)}`,
    });
  }
}
