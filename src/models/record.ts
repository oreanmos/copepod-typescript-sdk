// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Record mutation types that can be selected for a real-time subscription.
 */
export type RecordEventAction =
  | "create" | "update" | "delete";

/**
 * Optional filters and replay cursor for a real-time record subscription.
 */
export interface RealtimeSubscriptionOptions {
  /**
   * Subscribe only to these collection names. An empty list subscribes to
   * every collection the authenticated caller is allowed to list.
   */
  collections: string[];
  /**
   * Subscribe only to these mutation types. An empty list includes all
   * mutation types.
   */
  actions: RecordEventAction[];
  /**
   * Resume after this event identifier when the server still retains it.
   */
  last_event_id?: number | null;
}

/**
 * A real-time record event received via SSE.
 */
export interface RecordEvent {
  /**
   * Monotonic event cursor used with
   * `RealtimeSubscriptionOptions::last_event_id`.
   */
  id: number;
  action: string;
  collection: string;
  record: JsonValue;
  /**
   * The Space the event belongs to; absent for app and user collections.
   */
  space_id?: string | null;
}
