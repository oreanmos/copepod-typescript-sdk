// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { SharePermission } from './space_sharing.js';

/**
 * What a share link opens, as `GET shared/{token}` reports it.
 */
export type SharedLinkScope =
  | { kind: "space" }
  | { kind: "record"; collection: string; record_id: string }
  | { kind: string & {} };

/**
 * The answer of `GET shared/{token}`: no ids, creator or token hash.
 */
export interface SharedLinkInfo {
  permission: SharePermission;
  scope: SharedLinkScope;
  expires_at: string;
}

/**
 * An approved comment as a link visitor sees it.
 */
export interface SharedComment {
  id: string;
  author_name?: string | null;
  body: string;
  created: string;
}

/**
 * Who to tell about a new comment; only an API-key caller gets it.
 */
export interface SharedCommentNotify {
  space_id: string;
  collection: string;
  record_id: string;
  owner_user_ids: string[];
  /**
   * No other comment on the record in the previous 60 minutes.
   */
  first_in_hour: boolean;
}

/**
 * The answer of `POST shared/{token}/records/{collection}/{id}/comments`.
 */
export interface SharedCommentCreated {
  id: string;
  /**
   * Always `pending` on creation.
   */
  status: SpaceCommentStatus;
  notify?: SharedCommentNotify | null;
}

/**
 * Where a comment stands.
 */
export type SpaceCommentStatus =
  | "pending" | "approved" | "rejected" | "removed" | (string & {});

/**
 * A comment as a Space member sees it (`GET spaces/{id}/comments`).
 */
export interface SpaceComment {
  id: string;
  collection: string;
  record_id: string;
  author_name?: string | null;
  body: string;
  status: SpaceCommentStatus;
  created: string;
  decided_at?: string | null;
}

/**
 * An owner's decision on a comment.
 */
export type CommentDecision =
  | "approve" | "reject" | "remove";

/**
 * The answer of `POST spaces/{id}/comments/{comment_id}/decision`.
 */
export interface SpaceCommentDecided {
  id: string;
  status: SpaceCommentStatus;
}
