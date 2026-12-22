// Generated from copepod-rust-sdk src/api/observability.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/observability.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { Alert, ErrorGroup, ListResult } from '../models/index.js';

export class ObservabilityApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List error groups for an app.
   */
  async listErrors(appId: string): Promise<ListResult<ErrorGroup>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/errors`));
  }

  /**
   * Get a specific error group.
   */
  async getError(appId: string, groupId: string): Promise<ErrorGroup> {
    return this.c.get(`api/platform/apps/${seg('app_id', appId)}/errors/${seg('group_id', groupId)}`);
  }

  /**
   * Resolve an error group.
   */
  async resolveError(appId: string, groupId: string): Promise<JsonValue> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/errors/${seg('group_id', groupId)}/resolve`, {  });
  }

  /**
   * List alert rules for an app.
   */
  async listAlerts(appId: string): Promise<ListResult<Alert>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/alerts`));
  }

  /**
   * Create an alert rule.
   */
  async createAlert(appId: string, body: object): Promise<Alert> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/alerts`, body);
  }

  /**
   * Update an alert rule.
   */
  async updateAlert(appId: string, alertId: string, body: object): Promise<Alert> {
    return this.c.patch(`api/platform/apps/${seg('app_id', appId)}/alerts/${seg('alert_id', alertId)}`, body);
  }

  /**
   * Delete an alert rule.
   */
  async deleteAlert(appId: string, alertId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/alerts/${seg('alert_id', alertId)}`);
  }
}
