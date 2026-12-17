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

/** Hosts that may be reached without TLS: the machine itself. */
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * The key goes in a header of every request: it must not cross a network in the clear.
 * The error never repeats the address, which could hold a password.
 */
function checkUrl(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError('COPEPOD_URL must be an address such as https://cms.example.com.');
  }
  if (url.username || url.password) throw new UsageError('COPEPOD_URL must not hold a user name or a password.');
  if (url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.includes(url.hostname))) return;
  throw new UsageError('COPEPOD_URL must start with https:// (http:// only for localhost, 127.0.0.1 or [::1]).');
}

/** Read the environment; the error names what is missing, never a value. */
export function readEnv(env: Record<string, string | undefined>): CliEnv {
  const missing = Object.values(NAMES).filter((name) => !env[name]);
  if (missing.length) throw new UsageError(`Set ${missing.join(', ')} in the environment.`);
  checkUrl(env[NAMES.url]!);
  return { url: env[NAMES.url]!, orgId: env[NAMES.orgId]!, appId: env[NAMES.appId]!, key: env[NAMES.key]! };
}
