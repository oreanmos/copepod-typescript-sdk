// Generated from copepod-rust-sdk src/api/buckets.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/buckets.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { Bucket, ListResult } from '../models/index.js';

export class BucketsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List buckets for an organization.
   */
  async listBuckets(orgId: string): Promise<ListResult<Bucket>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/buckets`));
  }

  /**
   * Create a bucket.
   */
  async createBucket(orgId: string, body: object): Promise<Bucket> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/buckets`, body);
  }

  /**
   * Update a bucket.
   */
  async updateBucket(orgId: string, bucketId: string, body: object): Promise<Bucket> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/buckets/${seg('bucket_id', bucketId)}`, body);
  }

  /**
   * Delete a bucket.
   */
  async deleteBucket(orgId: string, bucketId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/buckets/${seg('bucket_id', bucketId)}`);
  }
}
