// @imports
import { seg, segPath } from '../core/path.js';
// @method createFileSignedUrl
  async createFileSignedUrl(appId: string, body: SignedUrlRequest): Promise<SignedUrlResponse> {
    return this.createSignedUrl(appId, body);
  }
// @method getSignedFile
  async getSignedFile(appId: string, key: string): Promise<Uint8Array> {
    return this.c.bytes({ method: 'GET', path: `api/platform/apps/${seg('app_id', appId)}/files/signed/${segPath('key', key)}`, headers: { Accept: '*/*' } });
  }
