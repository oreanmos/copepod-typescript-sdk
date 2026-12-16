// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

import type { JsonObject, JsonValue } from '../core/json.js';
import type { SpaceKind, SpaceWithRole } from './space.js';

/**
 * What `GET spaces/{id}` shows a signed-in user who is not a member of a
 * commons: its name and kind only, never members or settings.
 */
export interface SpaceVisitor {
  id: string;
  name: string;
  kind: SpaceKind;
}

/**
 * The answer of `crate::CopepodClient::get_space_view`: the member shape
 * (it carries `role`) or the visitor shape of a commons.
 */
/** A Space as the caller sees it: a member gets its role, a visitor of a commons the public view. */
export type SpaceView = { kind: 'member'; space: SpaceWithRole } | { kind: 'visitor'; space: SpaceVisitor };

/**
 * The literal `"space"` of `ShareLinkScope::Space`.
 */
export type SpaceKeyword =
  | "space";

/**
 * What a share link opens. Serialises as `"space"` or
 * `{"record_collection": .., "record_id": ..}`.
 */
export type ShareLinkScope =
  | SpaceKeyword
  | { record_collection: string; record_id: string };

/**
 * What a share link lets its holder do. Both levels read today.
 */
export type SharePermission =
  | "read" | "comment" | (string & {});

/**
 * A share link as listed. The token is never part of it.
 */
export interface SpaceShareLink {
  id: string;
  space_id: string;
  scope: ShareLinkScope;
  permission: SharePermission;
  created_by: string;
  expires_at: string;
  revoked_at?: string | null;
  created: string;
}

/**
 * Body of `POST spaces/{space_id}/share-links`.
 */
export interface ShareLinkCreate {
  scope: ShareLinkScope;
  permission: SharePermission;
  /**
   * RFC 3339. The server defaults to 30 days and allows at most 365.
   */
  expires_at?: string | null;
}

/**
 * Response of create and rotate: the only time the token is shown.
 */
export interface ShareLinkIssued {
  token: string;
  /**
   * API path of the link: `GET {url_path}/records/{collection}[/{id}]`.
   */
  url_path: string;
  link: SpaceShareLink;
}

/**
 * Query of the anonymous `shared/{token}/records/{collection}` list.
 * `expand` is refused through a link, so it has no field here.
 */
export interface SharedRecordsQuery {
  filter?: string | null;
  sort?: string | null;
  fields?: string | null;
  page?: number | null;
  /**
   * At most 100 per page.
   */
  per_page?: number | null;
}

/**
 * A contributor's proposed record or change to a commons.
 */
export interface SpaceSuggestion {
  id: string;
  space_id: string;
  collection: string;
  /**
   * The record a change targets; empty for a proposed new record.
   */
  record_id?: string;
  proposed: JsonValue;
  reason: string;
  /**
   * The contributor, or `former_member` after their account was deleted.
   */
  submitted_by: string;
  /**
   * `pending`, `accepted`, `rejected` or `withdrawn`.
   */
  status: string;
  decided_by?: string;
  decided_at?: string | null;
  decision_note?: string;
  /**
   * The record an accepted suggestion created or changed.
   */
  applied_record_id?: string;
  /**
   * The revision a change was proposed against, when the collection has a
   * `revision_field`.
   */
  base_rev?: string;
  applied_at?: string | null;
  created: string;
}

/**
 * Body of `POST spaces/{space_id}/suggestions`.
 */
export interface SuggestionCreate {
  collection: string;
  /**
   * The record to change; omit for a new record.
   */
  record_id?: string | null;
  /**
   * Schema fields of the collection, at most 16 KB serialised.
   */
  proposed: JsonValue;
  /**
   * Required, at most 1000 characters.
   */
  reason: string;
}

/**
 * Options of `crate::CopepodClient::list_space_suggestions`.
 */
export interface SuggestionListOptions {
  /**
   * `pending`, `accepted`, `rejected` or `withdrawn`.
   */
  status?: string | null;
  /**
   * 1 to 200; the server defaults to 50.
   */
  limit?: number | null;
  /**
   * The `next` of the previous page.
   */
  after?: string | null;
}

/**
 * One page of suggestions; pass `next` as `after` for the following one.
 */
export interface SuggestionPage {
  items: SpaceSuggestion[];
  next?: string | null;
}

/**
 * Response of accepting a suggestion.
 */
export interface SuggestionAccepted {
  suggestion: SpaceSuggestion;
  /**
   * The record the suggestion created or changed.
   */
  record: JsonValue;
}

/**
 * Response of a takedown.
 */
export interface TakedownResult {
  taken_down: boolean;
  record_id: string;
  /**
   * The record's author, or null.
   */
  created_by?: string | null;
}

/** The scope that opens the whole Space. */
export function wholeSpaceScope(): ShareLinkScope {
  return 'space';
}

/** The scope that opens one record. */
export function recordScope(collection: string, recordId: string): ShareLinkScope {
  return { record_collection: collection, record_id: recordId };
}
