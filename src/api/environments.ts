// Generated from copepod-rust-sdk src/api/environments.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/environments.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg, withQuery } from '../core/path.js';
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
   * Delete the config entry `key` of an environment; `env` is `production` when `None`.
   */
  /** Delete the config entry `key` of an environment; `env` is `production` when left out. */
  async deleteConfigEntry(appId: string, key: string, env?: string | null): Promise<void> {
    return this.c.delete(withQuery(`api/platform/apps/${seg('app_id', appId)}/config`, [['key', key], ['env', env]]));
  }

  /**
   * Sends no key, which the server refuses with 400.
   */
  /** @deprecated It sends no key, which the server refuses with 400; use {@link deleteConfigEntry}. */
  async deleteConfig(appId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/config`);
  }
}
