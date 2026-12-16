// Generated from copepod-rust-sdk src/api/actions.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/actions.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { appBase } from '../core/routes.js';
import type { ActionEntry } from '../models/index.js';

export class ActionsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all available actions.
   */
  async listActions(): Promise<ActionEntry[]> {
    return this.c.get('api/platform/actions');
  }

  /**
   * Get the action permission matrix for an app.
   */
  async getActionMatrix(orgId: string, appId: string): Promise<JsonValue> {
    return this.c.get(`${appBase(orgId, appId)}/action-matrix`);
  }

  /**
   * Update an action-role mapping in the permission matrix.
   */
  async updateActionMatrix(orgId: string, appId: string, actionKey: string, body: object): Promise<JsonValue> {
    return this.c.put(`${appBase(orgId, appId)}/action-matrix/${seg('action_key', actionKey)}`, body);
  }

  /**
   * Synchronize actions with the server.
   */
  async syncActions(): Promise<void> {
    return this.c.postEmpty('api/platform/actions/sync', {  });
  }
}
