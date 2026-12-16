// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { SpaceRole } from './space.js';

/**
 * What happened. Kinds the SDK does not know deserialize as `Other`.
 */
export type SpaceActivityKind =
  | "item.added" | "item.edited" | "item.deleted" | "member.joined" | "member.left" | "member.removed" | "member.role_changed" | "invite.sent" | "comment.approved" | "comment.pending" | (string & {});

/**
 * Whether a person still belongs to the Space.
 */
export type SpaceMembership =
  | "member" | "former" | (string & {});

/**
 * A person in the activity log. `display_name` is null for a former member
 * and for a hidden or unset name.
 */
export interface SpacePerson {
  user_id: string;
  display_name?: string | null;
  membership: SpaceMembership;
}

/**
 * The record an activity item is about.
 */
export interface SpaceActivityRecord {
  collection: string;
  record_id: string;
  deleted?: boolean;
}

/**
 * One entry of the activity log.
 */
export interface SpaceActivityItem {
  kind: SpaceActivityKind;
  created: string;
  /**
   * Null for `comment.*` events, which come from visitors.
   */
  actor?: SpacePerson | null;
  subject?: SpacePerson | null;
  record?: SpaceActivityRecord | null;
  role?: SpaceRole | null;
  invite_email?: string | null;
}

/**
 * A page of the activity log, newest first.
 */
export interface SpaceActivityPage {
  items: SpaceActivityItem[];
  /**
   * Pass as `before` for the next page; null ends paging.
   */
  next_before?: string | null;
}
