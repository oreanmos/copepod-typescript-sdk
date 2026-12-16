// Generated from copepod-rust-sdk src/api/space_sharing.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/space_sharing.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import type { JsonObject, JsonValue } from '../core/json.js';
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import { isIpAddress } from './audience.js';
import type { CommentDecision, ItemsResponse, ListResult, ShareLinkCreate, ShareLinkIssued, SharedComment, SharedCommentCreated, SharedLinkInfo, SharedRecordsQuery, SpaceComment, SpaceCommentDecided, SpaceCommentStatus, SpaceShareLink } from '../models/index.js';

const MAX_TOKEN_BYTES = 256;
const RFC3339 = /^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})$/;

function base(orgId: string, appId: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`;
}

function validateExpiry(expiresAt: string | null | undefined): void {
  if (expiresAt != null && (!RFC3339.test(expiresAt) || Number.isNaN(Date.parse(expiresAt)))) {
    throw CopepodError.invalidArgument('expires_at must be an RFC 3339 timestamp');
  }
}

/** The server counts any lookup of an unknown token against the caller's address, so a malformed one is never sent. */
function validateToken(token: string): void {
  if (!/^[A-Za-z0-9]+$/.test(token)) throw CopepodError.invalidArgument('token must be ASCII letters and digits');
  if (token.length > MAX_TOKEN_BYTES) throw CopepodError.invalidArgument('token is too long');
}

export class SpaceSharingApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Make a share link (`POST spaces/{id}/share-links`, owner or editor).
   *
   * The token is returned once, in `ShareLinkIssued`. A record scope
   * must name a record the caller can view in a space-scoped collection.
   */
  async createShareLink(orgId: string, appId: string, spaceId: string, body: ShareLinkCreate): Promise<ShareLinkIssued> {
    validateId('space_id', spaceId);
    validateExpiry(body.expires_at);
    if (body.permission !== 'read' && body.permission !== 'comment') {
      throw CopepodError.invalidArgument('permission must be read or comment');
    }
    if (typeof body.scope === 'object' && body.scope !== null) {
      validateId('record_collection', body.scope.record_collection);
      validateId('record_id', body.scope.record_id);
    }
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/share-links`, body);
  }

  /**
   * List a Space's unrevoked share links, never their tokens (owner or
   * editor).
   */
  async listShareLinks(orgId: string, appId: string, spaceId: string): Promise<SpaceShareLink[]> {
    validateId('space_id', spaceId);
    const list = await this.c.get<ItemsResponse<SpaceShareLink>>(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/share-links`);
    return list.items;
  }

  /**
   * Revoke a link (`DELETE share-links/{id}`, owner or editor). Its token
   * answers 410 `link_revoked` from then on.
   */
  async revokeShareLink(orgId: string, appId: string, linkId: string): Promise<void> {
    validateId('link_id', linkId);
    return this.c.delete(`${base(orgId, appId)}/share-links/${seg('link_id', linkId)}`);
  }

  /**
   * Revoke a link and issue a new token with the same scope and
   * permission (`POST share-links/{id}/rotate`, owner or editor).
   *
   * `expires_at` defaults to the old expiry while it lies ahead. The new
   * link belongs to the caller, and a record scope is checked again as at
   * creation. A link already rotated or revoked is 410 `link_revoked`.
   */
  async rotateShareLink(orgId: string, appId: string, linkId: string, expiresAt?: string | null): Promise<ShareLinkIssued> {
    validateId('link_id', linkId);
    validateExpiry(expiresAt);
    return this.c.post(`${base(orgId, appId)}/share-links/${seg('link_id', linkId)}/rotate`, { expires_at: expiresAt });
  }

  /**
   * List records through a link, without any credentials
   * (`GET shared/{token}/records/{collection}`).
   *
   * Hidden fields and `created_by` are stripped; a record link returns
   * only its record. Filter, sort and `fields` may name only the
   * collection's visible fields (else 400); `per_page` is at most 100.
   */
  async listSharedRecords(orgId: string, appId: string, token: string, collection: string, query: SharedRecordsQuery): Promise<ListResult<JsonValue>> {
    validateToken(token);
    validateId('collection', collection);
    return this.c.json({
      method: 'GET',
      path: `${base(orgId, appId)}/shared/${seg('token', token)}/records/${seg('collection', collection)}`,
      query: { filter: query.filter, sort: query.sort, fields: query.fields, page: query.page, per_page: query.per_page },
      auth: 'none',
    });
  }

  /**
   * Get one record through a link, without any credentials
   * (`GET shared/{token}/records/{collection}/{id}`). A record link
   * answers 404 for any other record.
   */
  async getSharedRecord(orgId: string, appId: string, token: string, collection: string, recordId: string): Promise<JsonValue> {
    validateToken(token);
    validateId('collection', collection);
    validateId('record_id', recordId);
    return this.c.getPublic(`${base(orgId, appId)}/shared/${seg('token', token)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}`);
  }

  /**
   * What a link opens and at which level (`GET shared/{token}`, no
   * credentials). 404 `share_link_not_found`, 429 `link_rate_limited`.
   */
  async sharedLinkInfo(orgId: string, appId: string, token: string): Promise<SharedLinkInfo> {
    validateToken(token);
    return this.c.getPublic(`${base(orgId, appId)}/shared/${seg('token', token)}`);
  }

  /**
   * Approved comments on a record through a link, oldest first (no
   * credentials).
   */
  async listSharedComments(orgId: string, appId: string, token: string, collection: string, recordId: string): Promise<SharedComment[]> {
    validateToken(token);
    validateId('collection', collection);
    validateId('record_id', recordId);
    const list = await this.c.getPublic<ItemsResponse<SharedComment>>(`${base(orgId, appId)}/shared/${seg('token', token)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}/comments`);
    return list.items;
  }

  /**
   * Leave a comment through a `comment` link
   * (`POST shared/{token}/records/{collection}/{id}/comments`).
   *
   * Sends the app API key when the client has one (never a bearer) and
   * `client_ip` only when given; **an API-key caller must pass `client_ip`**
   * (the server answers 422 `comment_invalid` without it). With a key the
   * answer carries the `notify` block. `author_name` is omitted when
   * `None`. Errors: 401 (key of another app or without `records:write`),
   * 403 `link_read_only`, 404 `share_link_not_found`, 413 (body over 8 KB),
   * 422 `comment_invalid`, 429 `comment_rate_limited` /
   * `comment_queue_full` / `link_rate_limited`, 503 `comment_unavailable`.
   */
  async createSharedComment(orgId: string, appId: string, token: string, collection: string, recordId: string, authorName: string | null, body: string, clientIp?: string | null): Promise<SharedCommentCreated> {
    validateToken(token);
    validateId('collection', collection);
    validateId('record_id', recordId);
    if (clientIp != null && !isIpAddress(clientIp)) throw CopepodError.invalidArgument('client_ip must be an IP address');
    const payload: JsonObject = { body };
    if (authorName != null) payload.author_name = authorName;
    if (clientIp != null) payload.client_ip = clientIp;
    return this.c.json({
      method: 'POST',
      path: `${base(orgId, appId)}/shared/${seg('token', token)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}/comments`,
      json: payload,
      auth: this.c.hasApiKey ? 'apiKey' : 'none',
    });
  }

  /**
   * A Space's comments for a member (`GET spaces/{id}/comments`).
   * `record_id` is sent only when given; `status` only accepts `Approved`
   * or `Pending` (the server refuses any other with an uncoded 400, so the
   * SDK returns `InvalidArgument` before the call). The server also takes
   * a `limit` (default and maximum 200) that this method does not expose.
   * 403 `insufficient_role`, 404 `space_not_found`.
   */
  async listSpaceComments(orgId: string, appId: string, spaceId: string, recordId?: string | null, status?: SpaceCommentStatus | null): Promise<SpaceComment[]> {
    validateId('space_id', spaceId);
    if (recordId != null) validateId('record_id', recordId);
    if (status != null && status !== 'pending' && status !== 'approved') {
      throw CopepodError.invalidArgument('status must be approved or pending');
    }
    const list = await this.c.json<ItemsResponse<SpaceComment>>({
      method: 'GET',
      path: `${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/comments`,
      query: { record_id: recordId, status },
    });
    return list.items;
  }

  /**
   * An owner's decision on a comment
   * (`POST spaces/{id}/comments/{comment_id}/decision`). 403
   * `insufficient_role`; a comment already decided answers a plain 409
   * **without a code**.
   */
  async decideSpaceComment(orgId: string, appId: string, spaceId: string, commentId: string, decision: CommentDecision): Promise<SpaceCommentDecided> {
    validateId('space_id', spaceId);
    validateId('comment_id', commentId);
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/comments/${seg('comment_id', commentId)}/decision`, { decision: decision });
  }
}
