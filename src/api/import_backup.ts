// Generated from copepod-rust-sdk src/api/import_backup.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/import_backup.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import type { AppBackupHealth, AppBackupPolicy, BackupDestinationsResponse, BackupStatus, ImportDiscoverResponse, ImportExecuteRequest, ImportExecuteResponse } from '../models/index.js';

export class ImportBackupApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Upload a SQLite file and discover its tables.
   *
   * The file is sent as the raw request body (max 100 MiB). The response carries an
   * opaque `import_id` for `import_execute`.
   */
  async importDiscover(orgId: string, appId: string, file: Uint8Array | ArrayBuffer | Blob): Promise<ImportDiscoverResponse> {
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/import/discover`,
      body: file as BodyInit,
      contentType: 'application/octet-stream',
    });
  }

  /**
   * Execute an import of a file previously uploaded with `import_discover`.
   */
  async importExecute(orgId: string, appId: string, body: ImportExecuteRequest): Promise<ImportExecuteResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/import/execute`, body);
  }

  /**
   * Create a backup of an app.
   */
  async createBackup(orgId: string, appId: string, body: object): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/backup`, body);
  }

  /**
   * List available backups for an app.
   */
  async listBackups(orgId: string, appId: string): Promise<BackupStatus> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/backups`);
  }

  /**
   * Read the recurring backup protection policy for an app.
   */
  async getBackupPolicy(orgId: string, appId: string): Promise<AppBackupPolicy> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/backup-policy`);
  }

  /**
   * Replace the recurring backup protection policy for an app.
   */
  async updateBackupPolicy(orgId: string, appId: string, body: AppBackupPolicy): Promise<AppBackupPolicy> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/backup-policy`, body);
  }

  /**
   * Read exact-destination recovery protection health for an app.
   */
  async getBackupHealth(orgId: string, appId: string): Promise<AppBackupHealth> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/backup-health`);
  }

  /**
   * Restore an app from a backup.
   */
  async restoreBackup(orgId: string, appId: string, body: object): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/restore`, body);
  }

  /**
   * Get backup destinations configuration.
   */
  async getBackupDestinations(): Promise<BackupDestinationsResponse> {
    return this.c.get('api/platform/backups/destinations');
  }

  /**
   * Update backup destinations configuration.
   */
  async setBackupDestinations(body: object): Promise<BackupDestinationsResponse> {
    return this.c.put('api/platform/backups/destinations', body);
  }
}
