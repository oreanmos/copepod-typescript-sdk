// Generated from copepod-rust-sdk src/api/signed_urls.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/signed_urls.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg, segPath } from '../core/path.js';
import type { SignedUrlRequest, SignedUrlResponse } from '../models/index.js';

export class SignedUrlsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Create a signed URL for a file.
   */
  async createSignedUrl(appId: string, body: object): Promise<SignedUrlResponse> {
    return this.c.post(`api/platform/apps/${seg('app_id', appId)}/files/sign`, body);
  }

  /**
   * Create a signed URL for a file using the typed request model.
   */
  async createFileSignedUrl(appId: string, body: SignedUrlRequest): Promise<SignedUrlResponse> {
    return this.createSignedUrl(appId, body);
  }

  /**
   * Download a file using a signed key.
   */
  async getSignedFile(appId: string, key: string): Promise<Uint8Array> {
    return this.c.bytes({ method: 'GET', path: `api/platform/apps/${seg('app_id', appId)}/files/signed/${segPath('key', key)}`, headers: { Accept: '*/*' } });
  }
}
