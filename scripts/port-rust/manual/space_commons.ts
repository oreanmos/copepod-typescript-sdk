// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { byteLen, validateId } from '../core/validate.js';
// @top
const STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn'];
const MAX_REASON_CHARS = 1000;
const MAX_PROPOSED_BYTES = 16 * 1024;

function base(orgId: string, appId: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}`;
}

function validateReason(what: string, reason: string, required: boolean): void {
  const r = reason.trim();
  // eslint-disable-next-line no-control-regex
  if ((required && !r) || Array.from(r).length > MAX_REASON_CHARS || /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/.test(r)) {
    throw CopepodError.invalidArgument(
      `${what} must be ${required ? 'non-empty, ' : ''}at most ${MAX_REASON_CHARS} characters without control characters`,
    );
  }
}

function decisionPath(orgId: string, appId: string, spaceId: string, suggestionId: string, verb: string, note: string | null | undefined): string {
  validateId('space_id', spaceId);
  validateId('suggestion_id', suggestionId);
  validateReason('note', note ?? '', false);
  return `${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/suggestions/${seg('suggestion_id', suggestionId)}/${verb}`;
}

function noteBody(note: string | null | undefined): { note?: string } {
  return note == null ? {} : { note };
}
// @method createSpaceSuggestion
  async createSpaceSuggestion(orgId: string, appId: string, spaceId: string, body: SuggestionCreate): Promise<SpaceSuggestion> {
    validateId('space_id', spaceId);
    validateId('collection', body.collection);
    if (body.record_id != null) validateId('record_id', body.record_id);
    validateReason('reason', body.reason, true);
    const p = body.proposed;
    if (typeof p !== 'object' || p === null || Array.isArray(p) || Object.keys(p).length === 0) {
      throw CopepodError.invalidArgument('proposed must be a non-empty JSON object');
    }
    if (byteLen(JSON.stringify(p)) > MAX_PROPOSED_BYTES) throw CopepodError.invalidArgument('proposed must be at most 16 KB');
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/suggestions`, body);
  }
// @method listSpaceSuggestions
  async listSpaceSuggestions(orgId: string, appId: string, spaceId: string, options: SuggestionListOptions): Promise<SuggestionPage> {
    validateId('space_id', spaceId);
    if (options.status != null && !STATUSES.includes(options.status)) {
      throw CopepodError.invalidArgument('status must be pending, accepted, rejected or withdrawn');
    }
    if (options.limit != null && !(options.limit >= 1 && options.limit <= 200)) {
      throw CopepodError.invalidArgument('limit must be between 1 and 200');
    }
    return this.c.json({
      method: 'GET',
      path: `${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/suggestions`,
      query: [
        ['status', options.status],
        ['limit', options.limit],
        ['after', options.after],
      ],
    });
  }
