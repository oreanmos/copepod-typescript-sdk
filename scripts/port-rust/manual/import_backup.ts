// @imports
import { seg } from '../core/path.js';
// @method importDiscover
  async importDiscover(orgId: string, appId: string, file: Uint8Array | ArrayBuffer | Blob): Promise<ImportDiscoverResponse> {
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/import/discover`,
      body: file as BodyInit,
      contentType: 'application/octet-stream',
    });
  }
