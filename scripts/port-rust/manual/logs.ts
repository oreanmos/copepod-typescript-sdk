// The server names what a log entry records `handler_action` and `ip_address`; the older names are filled in.
// @imports
import { pageOf } from '../core/list.js';
// @top
function withOlderNames(log: ActionLog): ActionLog {
  return { ...log, action: log.action ?? log.handler_action ?? '', ip: log.ip ?? log.ip_address ?? null };
}
// @method listLogs
  async listLogs(): Promise<ListResult<ActionLog>> {
    const page = pageOf<ActionLog>(await this.c.get('api/platform/logs'));
    return { ...page, items: page.items.map(withOlderNames) };
  }
// @method getLog
  async getLog(id: string): Promise<ActionLog> {
    return withOlderNames(await this.c.get<ActionLog>(`api/platform/logs/${seg('id', id)}`));
  }
// @method cleanupLogs
  /** Delete log entries older than `days` (`DELETE logs/cleanup?days=`, as the server routes it). */
  async cleanupLogs(days: number): Promise<JsonValue> {
    return this.c.json({ method: 'DELETE', path: 'api/platform/logs/cleanup', query: { days: String(days) } });
  }
