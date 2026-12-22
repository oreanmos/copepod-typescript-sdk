// Generated from copepod-rust-sdk src/api/actions.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/actions.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import type { ActionEntry } from '../models/index.js';

export class ActionsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all available actions.
   */
  async listActions(): Promise<ActionEntry[]> {
    const actions = await this.c.get<ActionEntry[]>('api/platform/actions');
    return actions.map((a) => ({ ...a, key: a.key ?? a.action_key ?? '', group: a.group ?? a.handler_group ?? null }));
  }

  /**
   * Get the action permission matrix for an app: an array with one row per action
   * (`action_key`, `name`, `handler_group`, `is_public`, `allowed_role_ids`).
   */
  async getActionMatrix(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/action-matrix`);
  }

  /**
   * Update an action-role mapping in the permission matrix.
   */
  async updateActionMatrix(orgId: string, appId: string, actionKey: string, body: object): Promise<JsonValue> {
    return this.c.put(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/action-matrix/${seg('action_key', actionKey)}`, body);
  }

  /**
   * Synchronize actions with the server.
   */
  async syncActions(): Promise<void> {
    return this.c.postEmpty('api/platform/actions/sync', {  });
  }
}
