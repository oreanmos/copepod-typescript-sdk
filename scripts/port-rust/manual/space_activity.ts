// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
// @method listSpaceActivity
  async listSpaceActivity(orgId: string, appId: string, spaceId: string, limit: number | null | undefined, before: string | null | undefined, collections: readonly string[]): Promise<SpaceActivityPage> {
    validateId('space_id', spaceId);
    for (const name of collections) {
      validateId('collection', name);
      if (name.includes(',')) throw CopepodError.invalidArgument('collection names must not contain a comma');
    }
    return this.c.json({
      method: 'GET',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/spaces/${seg('space_id', spaceId)}/activity`,
      query: [
        ['limit', limit],
        ['before', before],
        ['collections', collections.length ? collections.join(',') : null],
      ],
    });
  }
