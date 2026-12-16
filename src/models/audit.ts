// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * An entry in the audit log.
 */
export interface AuditLogEntry {
  id: string;
  user_id?: string | null;
  action: string;
  resource_type?: string | null;
  resource_id?: string | null;
  metadata?: JsonValue | null;
  ip_address?: string | null;
  created_at: string;
}
