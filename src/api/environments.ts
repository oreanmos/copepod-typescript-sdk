// Generated from copepod-rust-sdk src/api/environments.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/environments.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { AppEnv, ConfigEntry, ListResult } from '../models/index.js';

export class EnvironmentsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List environments for an app.
   */
  async listEnvs(appId: string): Promise<ListResult<AppEnv>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/envs`));
  }

  /**
   * Create a new environment.
   */
  async createEnv(appId: string, body: object): Promise<AppEnv> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/envs`, body);
  }

  /**
   * Delete an environment.
   */
  async deleteEnv(appId: string, envId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/envs/${seg('env_id', envId)}`);
  }

  /**
   * Get remote config entries for an app.
   */
  async getConfig(appId: string): Promise<ListResult<ConfigEntry>> {
    return pageOf(await this.c.get(`api/platform/apps/${seg('app_id', appId)}/config`));
  }

  /**
   * Set a config entry.
   */
  async setConfig(appId: string, body: object): Promise<ConfigEntry> {
    return this.c.put(`api/platform/apps/${seg('app_id', appId)}/config`, body);
  }

  /**
   * Delete config entries for an app.
   */
  async deleteConfig(appId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/config`);
  }
}
