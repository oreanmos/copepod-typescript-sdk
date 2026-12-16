// @imports
import { RecordQueryBuilder } from '../core/query.js';
import { subscribeScoped, type RecordSubscription } from '../core/realtime.js';
import type { RealtimeSubscriptionOptions } from '../models/index.js';
// @method records
  /** Start building a record query for a collection. Refused ids surface from `list` / `getOne`. */
  records<T = JsonValue>(orgId: string, appId: string, collection: string): RecordQueryBuilder<T> {
    return new RecordQueryBuilder<T>(
      this.c,
      () => `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}`,
    );
  }
// @method deleteRecordResolvingIdentityConflict
  async deleteRecordResolvingIdentityConflict(orgId: string, appId: string, collection: string, recordId: string, keep: string): Promise<void> {
    const path = `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`;
    validateSegment('keep', keep);
    return this.c.delete(withQuery(path, [['resolve_identity_conflict', `keep:${keep}`]]));
  }
// @extra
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
