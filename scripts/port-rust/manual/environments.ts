// @method deleteConfigEntry
  /** Delete the config entry `key` of an environment; `env` is `production` when left out. */
  async deleteConfigEntry(appId: string, key: string, env?: string | null): Promise<void> {
    return this.c.delete(withQuery(`api/platform/apps/${seg('app_id', appId)}/config`, [['key', key], ['env', env]]));
  }
// @method deleteConfig
  /** @deprecated It sends no key, which the server refuses with 400; use {@link deleteConfigEntry}. */
  async deleteConfig(appId: string): Promise<void> {
    return this.c.delete(`api/platform/apps/${seg('app_id', appId)}/config`);
  }
