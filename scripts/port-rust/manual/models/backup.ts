// @append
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
