// Generated from copepod-rust-sdk src/api/storage.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/storage.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import type { MeStorageUsage } from '../models/index.js';

export class StorageApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * GET `…/auth/{collection}/me/storage` with the app-user bearer: the signed-in user's own
   * storage usage. `used_bytes` includes originals kept beside optimised images;
   * `file_count` and `optimised_saved_bytes` exclude files whose original is kept.
   * Older servers answer 404 (see `CopepodError::is_route_missing`).
   *
   * # Errors
   * `InvalidArgument` for an empty id.
   */
  async meStorageUsage(orgId: string, appId: string, collection: string): Promise<MeStorageUsage> {
    validateId('org_id', orgId);
    validateId('app_id', appId);
    validateId('collection', collection);
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/storage`);
  }
}
