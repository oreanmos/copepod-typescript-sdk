// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
export interface BackupInfo {
  id?: string;
  filename: string;
  size_bytes: number;
  status?: string;
  trigger?: string;
  destination?: string;
  destination_meta?: JsonValue;
  shard_count?: number;
  file_count?: number;
  created?: string;
  completed_at?: string | null;
}

export interface BackupStatus {
  app_id: string;
  snapshots: BackupInfo[];
}

export interface CreateBackupRequest {
  destination_id?: string | null;
  destination_ids?: string[];
}

export interface RestoreRequest {
  backup_id?: string | null;
  snapshot_name?: string;
}

export interface CreateBackupResponse {
  status: string;
  backup_id: string;
  filename: string;
  destination: JsonValue;
  shard_count: number;
  file_count: number;
}

export interface AppBackupPolicy {
  enabled?: boolean;
  interval_hours?: number;
  interval_minutes?: number | null;
  retention_days?: number;
  destination_id?: string | null;
  destination_ids?: string[];
}

export interface AppBackupHealth {
  status: string;
  enabled: boolean;
  target_rpo_minutes: number;
  latest_recovery_point_at?: string | null;
  age_minutes?: number | null;
  required_destinations: number;
  successful_destinations: number;
  required_destination_ids?: string[];
  successful_destination_ids?: string[];
  latest_attempt_at?: string | null;
  latest_attempt_status?: string | null;
  latest_attempt_reason?: string | null;
  reason?: string | null;
}

/**
 * Status of a durable managed-database backup or restore job.
 */
export type VolumeBackupStatus =
  | "pending" | "in_progress" | "completed" | "failed" | (string & {});

/**
 * A streamed, remote managed-database backup artifact.
 */
export interface VolumeBackup {
  id: string;
  volume_id: string;
  deployed_app_id: string;
  filename: string;
  size_bytes: number;
  status: VolumeBackupStatus;
  destination: string;
  destination_meta: JsonValue;
  checksum_sha256?: string | null;
  error_message?: string | null;
  created: string;
  updated: string;
  completed_at?: string | null;
}

/**
 * Durable status of a managed-database restore.
 */
export interface ManagedDatabaseRestoreJob {
  id: string;
  backup_id: string;
  safety_backup_id: string;
  deployed_app_id: string;
  status: VolumeBackupStatus;
  error_message?: string | null;
  created: string;
  updated: string;
  completed_at?: string | null;
}

/**
 * Backup artifacts and restore jobs for a managed database.
 */
export interface ManagedDatabaseBackupsResponse {
  items: VolumeBackup[];
  restore_jobs: ManagedDatabaseRestoreJob[];
}

/**
 * Request a managed-database backup using an explicit or default destination.
 */
export interface TriggerDatabaseBackupRequest {
  destination_id?: string | null;
}

/**
 * Request a checksum-verified restore with a separate recovery point.
 */
export interface RestoreDatabaseBackupRequest {
  confirmation: string;
  safety_backup_id: string;
}

/**
 * Response returned after deleting a managed-database backup.
 */
export interface ManagedDatabaseBackupDeleteResponse {
  deleted: boolean;
}

export interface BackupDestination {
  id: string;
  name: string;
  kind: string;
  enabled?: boolean | null;
  config?: JsonValue | null;
}

export interface BackupDestinationsResponse {
  destinations: BackupDestination[];
  default_destination_id?: string | null;
}

export interface BackupDestinationsUpdateRequest {
  destinations: BackupDestination[];
  default_destination_id?: string | null;
}

/**
 * One column of a table found in an uploaded import file.
 */
export interface ImportColumn {
  name: string;
  sqlite_type: string;
  copepod_type: string;
  not_null: boolean;
  is_pk: boolean;
}

/**
 * One table found in an uploaded import file.
 */
export interface ImportTable {
  name: string;
  row_count: number;
  columns: ImportColumn[];
}

/**
 * Response of `import/discover`: the tables found and the opaque id of the stored upload.
 */
export interface ImportDiscoverResponse {
  /**
   * 32 hex characters; pass it to `import/execute`. Uploads expire after an hour.
   */
  import_id: string;
  tables: ImportTable[];
}

/**
 * Request body of `import/execute`; the server never accepts a path.
 */
export interface ImportExecuteRequest {
  /**
   * The `import_id` returned by `import/discover`.
   */
  import_id: string;
  /**
   * Tables to import; empty imports every table found.
   */
  tables?: string[];
}

/**
 * Response of `import/execute`.
 */
export interface ImportExecuteResponse {
  tables_imported: number;
  rows_imported: number;
  errors?: string[];
}

export interface ImageTransformRequest {
  width?: number | null;
  height?: number | null;
  fit?: string | null;
  format?: string | null;
  quality?: number | null;
}

export interface SignedUrlRequest {
  key: string;
  expires_in?: number | null;
  transform?: ImageTransformRequest | null;
}

export interface SignedUrlResponse {
  url: string;
  token?: string | null;
  expires?: number | null;
  expires_at?: string | null;
  transform?: string | null;
}

/** Build the exact confirmation required by the restore endpoint. */
export function restoreBackupConfirmed(backupId: string, safetyBackupId: string): RestoreDatabaseBackupRequest {
  return { confirmation: `restore:${backupId}`, safety_backup_id: safetyBackupId };
}

/** The query string of an image transform (`w`, `h`, `fit`, `format`, `q`), empty when nothing is set. */
export function imageTransformQuery(t: ImageTransformRequest): string {
  const q = new URLSearchParams();
  if (t.width != null) q.append('w', String(t.width));
  if (t.height != null) q.append('h', String(t.height));
  if (t.fit != null) q.append('fit', t.fit);
  if (t.format != null) q.append('format', t.format);
  if (t.quality != null) q.append('q', String(t.quality));
  return q.toString();
}
