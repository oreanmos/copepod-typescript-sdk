// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * An entry in the audit log.
 */
/**
 * An entry in the audit log, as an item of `listAuditLogs`.
 */
export interface AuditLogEntry {
  id: string;
  actor_id?: string | null;
  actor_type?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  metadata?: JsonValue;
  ip?: string | null;
  created: string;
}
