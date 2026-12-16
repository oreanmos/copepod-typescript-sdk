// @imports
import { seg } from '../core/path.js';
// @method deleteManagedDatabaseBackup
  async deleteManagedDatabaseBackup(orgId: string, deploymentId: string, backupId: string): Promise<ManagedDatabaseBackupDeleteResponse> {
    return this.c.json({
      method: 'DELETE',
      path: `api/platform/orgs/${seg('org_id', orgId)}/databases/${seg('deployment_id', deploymentId)}/backups/${seg('backup_id', backupId)}`,
    });
  }
