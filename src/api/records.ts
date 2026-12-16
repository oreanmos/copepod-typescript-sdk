// Generated from copepod-rust-sdk src/api/records.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/records.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { seg, validateSegment, withQuery } from '../core/path.js';
import { RecordQueryBuilder } from '../core/query.js';
import { subscribeScoped, type RecordSubscription } from '../core/realtime.js';
import type { RealtimeSubscriptionOptions } from '../models/index.js';

export class RecordsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Start building a record query for a collection.
   */
  /** Start building a record query for a collection. Refused ids surface from `list` / `getOne`. */
  records<T = JsonValue>(orgId: string, appId: string, collection: string): RecordQueryBuilder<T> {
    return new RecordQueryBuilder<T>(
      this.c,
      () => `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}`,
    );
  }

  /**
   * Create a new record in a collection.
   */
  async createRecord(orgId: string, appId: string, collection: string, body: object): Promise<JsonValue> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}`;
    return this.c.post(path, body);
  }

  /**
   * Update an existing record.
   */
  async updateRecord(orgId: string, appId: string, collection: string, recordId: string, body: object): Promise<JsonValue> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`;
    return this.c.patch(path, body);
  }

  /**
   * Delete a record.
   */
  async deleteRecord(orgId: string, appId: string, collection: string, recordId: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`;
    return this.c.delete(path);
  }

  /**
   * Delete an auth record whose id also exists in another auth collection of the app,
   * naming the collection that keeps the id (`?resolve_identity_conflict=keep:<keep>`).
   * Platform administrators and API keys can resolve; a user (JWT) caller gets
   * `identity_conflict` with `rows: []`. The row, its sessions and its one-time tokens go; the
   * other account keeps every id-keyed row, but the id's refresh families all end, so the kept
   * account signs in again too.
   *
   * A `keep` that names a collection that does not hold the id, or the collection being
   * deleted, is answered 409 `identity_conflict` with `rows` (not `identity_resolution_stale`,
   * which means the id no longer collides).
   *
   * `collection`, `record_id` and `keep` are checked like every SDK id (one plain path segment,
   * else `InvalidArgument` before any request). A refusal arrives as a typed error:
   * `crate::error::CopepodError::is_identity_conflict` (read `api_details()["rows"]`),
   * `crate::error::CopepodError::is_invalid_identity_resolution` or
   * `crate::error::CopepodError::is_identity_resolution_stale`.
   */
  async deleteRecordResolvingIdentityConflict(orgId: string, appId: string, collection: string, recordId: string, keep: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`;
    validateSegment('keep', keep);
    return this.c.delete(withQuery(path, [['resolve_identity_conflict', `keep:${keep}`]]));
  }

  /** Subscribe to real-time record events of an app. */
  async subscribe(orgId: string, appId: string, signal?: AbortSignal): Promise<RecordSubscription> {
    return subscribeScoped(this.c, orgId, appId, null, {}, signal);
  }

  /**
   * Subscribe to real-time record events with collection, action and replay filters. App-user
   * events are still constrained by the server's list rules and field permissions.
   */
  async subscribeWithOptions(orgId: string, appId: string, options: Partial<RealtimeSubscriptionOptions>, signal?: AbortSignal): Promise<RecordSubscription> {
    return subscribeScoped(this.c, orgId, appId, null, options, signal);
  }
}
