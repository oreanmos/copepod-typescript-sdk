// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
/**
 * Whether a Space is closed to its members or an open commons.
 */
export type SpaceKind =
  | "private" | "commons" | (string & {});

/**
 * A member's role in a Space.
 */
export type SpaceRole =
  | "owner" | "editor" | "viewer" | "contributor" | "moderator" | (string & {});

/**
 * A shared data container with its own database file.
 */
export interface Space {
  id: string;
  app_id: string;
  name: string;
  kind: SpaceKind;
  owner_user_id: string;
  anonymous_read?: boolean;
  created: string;
  deleted_at?: string | null;
}

/**
 * A Space with the caller's role in it (`GET spaces`, accept invite).
 */
export interface SpaceWithRole extends Space {
  role: SpaceRole;
}

/**
 * A user's membership of a Space.
 */
export interface SpaceMember {
  space_id: string;
  user_id: string;
  role: SpaceRole;
  added_by: string;
  created: string;
  /**
   * The member's chosen name; null when unset or hidden.
   */
  display_name?: string | null;
}

/**
 * Body of `POST spaces`.
 */
export interface SpaceCreate {
  name: string;
  /**
   * `private` or `commons`.
   */
  kind?: SpaceKind;
}

/**
 * A pending invitation to join a Space. The emailed token is never returned.
 */
export interface SpaceInvite {
  id: string;
  space_id: string;
  email: string;
  role: SpaceRole;
  invited_by?: string;
  /**
   * `pending`, `accepted` or `revoked`.
   */
  status: string;
  expires_at: string;
  created?: string;
}

/**
 * Where an invite stands (`POST space-invites/preview`).
 */
export type SpaceInvitePreviewStatus =
  | "pending" | "expired" | "revoked" | "accepted" | (string & {});

/**
 * What an invite link shows before sign-in. All keys are always present;
 * for every status but `pending` the six card fields are `None`.
 */
export interface SpaceInvitePreview {
  space_name?: string | null;
  role?: SpaceRole | null;
  inviter_email?: string | null;
  member_count?: number | null;
  /**
   * First character, `***`, then the domain.
   */
  invited_email_masked?: string | null;
  created?: string | null;
  expires_at: string;
  status: SpaceInvitePreviewStatus;
}

/**
 * Body of `POST spaces/{space_id}/invites`. Which roles a Space accepts
 * depends on its kind; the server answers 400 for a role it refuses.
 */
export interface SpaceInviteCreate {
  email: string;
  role: SpaceRole;
}

/**
 * Details of a 409 `revision_conflict` on an `If-Match` update.
 */
export interface RevisionConflict {
  /**
   * The stored revision (a JSON number).
   */
  current_rev: JsonValue;
}

/**
 * Header and precondition options for `crate::CopepodClient::update_record_with`.
 */
export interface RecordUpdateOptions {
  /**
   * Send `X-Space-Id` (required for space-scoped collections).
   */
  space_id?: string | null;
  /**
   * Send `If-Match: <rev>`; the collection must declare
   * `options.revision_field`.
   */
  if_match?: string | null;
}
