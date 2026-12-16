// Generated from copepod-rust-sdk src/api/audit_logs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/audit_logs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { withQuery } from '../core/path.js';

export class AuditLogsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List audit log entries (admin only).
   *
   * Supports pagination via `page` and `per_page` query parameters.
   */
  async listAuditLogs(page?: number | null, perPage?: number | null): Promise<JsonValue> {
    return this.c.get(withQuery('api/platform/logs/audit', [['page', page], ['per_page', perPage]]));
  }
}
