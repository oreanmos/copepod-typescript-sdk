// The four variables the command reads. The key comes from the environment
// only: a flag would end up in shell history and CI logs.
import { UsageError } from './usage.js';

export interface CliEnv {
  url: string;
  orgId: string;
  appId: string;
  key: string;
}

const NAMES: Record<keyof CliEnv, string> = {
  url: 'COPEPOD_URL',
  orgId: 'COPEPOD_ORG_ID',
  appId: 'COPEPOD_APP_ID',
  key: 'COPEPOD_CONTENT_KEY',
};

/** Read the environment; the error names what is missing, never a value. */
export function readEnv(env: Record<string, string | undefined>): CliEnv {
  const missing = Object.values(NAMES).filter((name) => !env[name]);
  if (missing.length) throw new UsageError(`Set ${missing.join(', ')} in the environment.`);
  return { url: env[NAMES.url]!, orgId: env[NAMES.orgId]!, appId: env[NAMES.appId]!, key: env[NAMES.key]! };
}
