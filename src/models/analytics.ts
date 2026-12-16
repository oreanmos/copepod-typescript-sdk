// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { LeadAcquisition } from './audience.js';

/**
 * One analytics event in a `CopepodClient::track_events`
 * batch. Only `name` and `occurred_at` are required; every optional field is
 * omitted from the JSON when `None`.
 */
export interface AnalyticsEvent {
  /**
   * Event name: one of the `event_names` constants or `custom:<name>`.
   */
  name: string;
  /**
   * When the event happened; serialised as RFC 3339 UTC.
   */
  occurred_at: string;
  /**
   * The app user's id (`[A-Za-z0-9_-]`, 1–128 bytes); required for
   * `activated`.
   */
  user_id?: string | null;
  /**
   * Page path; must start with `/` and is at most 512 bytes.
   */
  path?: string | null;
  /**
   * Referring page URL; only its host is stored.
   */
  referrer?: string | null;
  /**
   * The visitor's IP address as the server sees it. Never sent from a
   * browser and never stored; with `user_agent` it feeds the anonymous
   * daily visitor hash.
   */
  ip?: string | null;
  /**
   * The visitor's user agent. Never stored; feeds the visitor hash and the
   * bot filter.
   */
  user_agent?: string | null;
  /**
   * First-touch attribution.
   */
  acquisition?: LeadAcquisition | null;
  /**
   * Up to 10 scalar properties (string, number or bool values).
   */
  props?: JsonObject | null;
}

/**
 * Response of a `track_events` batch: `202` even when single events inside it
 * were rejected.
 */
export interface TrackEventsResponse {
  /**
   * Events stored.
   */
  accepted: number;
  /**
   * Events dropped as bots or excluded (test) users.
   */
  filtered: number;
  /**
   * Events refused, with the index in the request batch and the server's
   * rejection code.
   */
  rejected?: RejectedEvent[];
}

/**
 * One refused event inside a `TrackEventsResponse`.
 */
export interface RejectedEvent {
  /**
   * Index of the event in the request batch.
   */
  index: number;
  /**
   * The server's rejection code (for example `reserved_event`,
   * `invalid_user_id`, `invalid_props`).
   */
  code: string;
}
