// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { validateId } from '../core/validate.js';
import { isIpAddress } from './audience.js';
// @top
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
// @method createShareLink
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
// @method listSharedRecords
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
// @method createSharedComment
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
// @method listSpaceComments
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
