// Generated from copepod-rust-sdk src/api/space_activity.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/space_activity.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import type { SpaceActivityPage } from '../models/index.js';

export class SpaceActivityApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List a Space's activity (`GET spaces/{id}/activity`, app-user bearer).
   *
   * `limit` and `before` (the previous page's `next_before`) are sent only
   * when given (the server clamps `limit` to 10-50); `collections` narrows item and comment events and is sent
   * comma-joined only when not empty. A name holding a comma or a path
   * character is `InvalidArgument` before any call.
   */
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
}
