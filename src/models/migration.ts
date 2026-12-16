// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * A registered app migration in the control plane.
 */
export interface AppMigration {
  id: string;
  app_id: string;
  version: number;
  name: string;
  checksum: string;
  applied_at?: string | null;
  created_at?: string;
}

/**
 * A single migration in a sync request.
 */
export interface MigrationInput {
  version: number;
  name: string;
  sql: string;
}

/**
 * Request body for POST .../migrations/sync
 */
export interface MigrationSyncRequest {
  migrations: MigrationInput[];
}

/**
 * Response from the migration sync endpoint.
 */
export interface MigrationSyncResponse {
  applied: number[];
  already_applied: number[];
  current_version: number;
}
