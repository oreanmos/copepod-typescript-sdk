import { seg } from './path.js';
import { validateId } from './validate.js';

/** `api/platform/orgs/{org_id}/apps/{app_id}`, each id checked as one path segment. */
export function base(orgId: string, appId: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`;
}

/** Like {@link base}, with the ids also ASCII without whitespace (the trust routes). */
export function appBase(orgId: string, appId: string): string {
  validateId('org_id', orgId);
  validateId('app_id', appId);
  return base(orgId, appId);
}
