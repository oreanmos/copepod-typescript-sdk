// Generated from copepod-rust-sdk src/api/space_commons.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/space_commons.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import { byteLen, validateId } from '../core/validate.js';
import type { SpaceSuggestion, SuggestionAccepted, SuggestionCreate, SuggestionListOptions, SuggestionPage, TakedownResult } from '../models/index.js';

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

export class SpaceCommonsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Propose a new record, or with `record_id` a change, to a commons
   * (`POST spaces/{id}/suggestions`, contributor or above).
   *
   * `proposed` must be an object of at most 16 KB naming schema fields of
   * a space-scoped collection (not `id`, `created`, `updated`,
   * `created_by`, owner, read-only or hidden fields: 400). Errors: 429
   * `suggestion_rate_limited` (20 an hour per commons, 60 across the app,
   * 100 waiting).
   */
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

  /**
   * List a commons' suggestions (`GET spaces/{id}/suggestions`).
   * Moderators and owners see all, contributors their own.
   *
   * Pages are cursor-based: pass `SuggestionPage::next` as
   * `SuggestionListOptions::after` until it is `None`.
   */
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

  /**
   * Accept a suggestion and apply it to the commons
   * (`POST .../suggestions/{id}/accept`, moderator or owner).
   *
   * The collection's create or update rule is evaluated as the accepting
   * moderator. Errors: 409 `suggestion_decided`, 409 `revision_conflict`
   * (the record moved on since the proposal; see
   * `CopepodError::revision_conflict_details`), 403 when the rule
   * refuses (the suggestion stays pending), 404 `suggestion_not_found`.
   */
  async acceptSpaceSuggestion(orgId: string, appId: string, spaceId: string, suggestionId: string, note?: string | null): Promise<SuggestionAccepted> {
    const path = decisionPath(orgId, appId, spaceId, suggestionId, 'accept', note);
    return this.c.post(path, noteBody(note));
  }

  /**
   * Reject a suggestion (`POST .../suggestions/{id}/reject`, moderator or
   * owner). Returns the decided suggestion; 409 `suggestion_decided` when
   * it was decided before.
   */
  async rejectSpaceSuggestion(orgId: string, appId: string, spaceId: string, suggestionId: string, note?: string | null): Promise<SpaceSuggestion> {
    const path = decisionPath(orgId, appId, spaceId, suggestionId, 'reject', note);
    return this.c.post(path, noteBody(note));
  }

  /**
   * Take a record down from a commons
   * (`POST spaces/{id}/records/{collection}/{record_id}/takedown`,
   * moderator or owner).
   *
   * Removes the record, its journal entries, its original files and what
   * suggestions about it proposed. Repeating it after a failure is safe.
   * `reason` is required (1000 characters) and goes to the audit trail.
   */
  async takedownSpaceRecord(orgId: string, appId: string, spaceId: string, collection: string, recordId: string, reason: string): Promise<TakedownResult> {
    validateId('space_id', spaceId);
    validateId('collection', collection);
    validateId('record_id', recordId);
    validateReason('reason', reason, true);
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/records/${seg('collection', collection)}/${seg('record_id', recordId)}/takedown`, { reason: reason });
  }
}
