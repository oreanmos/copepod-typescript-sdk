// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface AppEnv {
  id: string;
  app_id: string;
  name: string;
  slug: string;
  config?: string | null;
  created: string;
  updated: string;
}

export interface AppEnvCreate {
  name: string;
  slug: string;
  config?: string | null;
}

export interface ConfigEntry {
  id: string;
  /**
   * Empty in the list of an app, which leaves it out.
   */
  app_id?: string;
  env: string;
  key: string;
  value: string;
  secret: boolean;
  version: number;
  created: string;
  updated: string;
}

export interface ConfigEntryUpsert {
  key: string;
  value: string;
  secret?: boolean;
  env?: string | null;
}
