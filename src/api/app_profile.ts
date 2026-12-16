// Generated from copepod-rust-sdk src/api/app_profile.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/app_profile.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { base } from '../core/routes.js';
import { validateId } from '../core/validate.js';
import type { AppProfile } from '../models/index.js';

function profilePath(orgId: string, appId: string, collection: string): string {
  return `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/profile`;
}

export class AppProfileApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Read the caller's own auth record (`GET auth/{collection}/me`, app-user
   * bearer). Credentials and the collection's hidden fields are never in it.
   * The server answers 401 for a missing or foreign token, an API key, or a
   * collection that does not hold the caller.
   */
  async appAuthMe(orgId: string, appId: string, collection: string): Promise<JsonValue> {
    validateId('collection', collection);
    return this.c.get(`${base(orgId, appId)}/auth/${seg('collection', collection)}/me`);
  }

  /**
   * Read the caller's name (`GET auth/{collection}/me/profile`, app-user bearer).
   */
  async getMyProfile(orgId: string, appId: string, collection: string): Promise<AppProfile> {
    validateId('collection', collection);
    return this.c.get(profilePath(orgId, appId, collection));
  }

  /**
   * Change the caller's name (`PATCH auth/{collection}/me/profile`); `None`
   * clears it. 422 `name_invalid` for a bad name, 403 `name_readonly` when
   * the name cannot be changed, 413 for an oversized body.
   */
  async updateMyProfile(orgId: string, appId: string, collection: string, name?: string | null): Promise<AppProfile> {
    validateId('collection', collection);
    return this.c.patch(profilePath(orgId, appId, collection), { name: name });
  }
}
