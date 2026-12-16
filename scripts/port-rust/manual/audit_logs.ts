// @imports
import { withQuery } from '../core/path.js';
// @method listAuditLogs
  async listAuditLogs(page?: number | null, perPage?: number | null): Promise<JsonValue> {
    return this.c.get(withQuery('api/platform/logs/audit', [['page', page], ['per_page', perPage]]));
  }
