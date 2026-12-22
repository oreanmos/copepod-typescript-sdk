// Generated from copepod-rust-sdk src/api/logs.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/logs.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ActionLog, ListResult, LogStats } from '../models/index.js';

export class LogsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List action logs (with optional query parameters).
   */
  async listLogs(): Promise<ListResult<ActionLog>> {
    return pageOf(await this.c.get('api/platform/logs'));
  }

  /**
   * Get a single log entry by ID.
   */
  async getLog(id: string): Promise<ActionLog> {
    return this.c.get(`api/platform/logs/${seg('id', id)}`);
  }

  /**
   * Get aggregated log statistics.
   */
  async getLogStats(): Promise<LogStats> {
    return this.c.get('api/platform/logs/stats');
  }

  /**
   * Clean up logs older than the given number of days.
   */
  /** Delete log entries older than `days` (`DELETE logs/cleanup?days=`, as the server routes it). */
  async cleanupLogs(days: number): Promise<JsonValue> {
    return this.c.json({ method: 'DELETE', path: 'api/platform/logs/cleanup', query: { days: String(days) } });
  }
}
