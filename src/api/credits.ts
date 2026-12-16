// Generated from copepod-rust-sdk src/api/credits.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/credits.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import type { CreditCheckRequest, CreditCheckResponse, CreditReportRequest, CreditReportResponse, CreditStatus } from '../models/index.js';

function base(orgId: string, appId: string, collection: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/credits`;
}

function validateKind(kind: string): void {
  const named = (prefix: string) => kind.startsWith(prefix) && kind.length > prefix.length;
  if (!(kind === 'ai' || named('ai:') || named('connector:'))) {
    throw CopepodError.invalidArgument('kind must be `ai`, `ai:<name>` or `connector:<name>`');
  }
}

export class CreditsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * This month's credit allowance, top-ups and spend by kind.
   */
  async getCurrentCredits(orgId: string, appId: string, collection: string): Promise<CreditStatus> {
    return this.c.get(base(orgId, appId, collection));
  }

  /**
   * Check that enough credits are left before spending.
   *
   * Fails with 402 `credits_exhausted` when not
   * (`CopepodError::credits_exhausted_details`).
   */
  async checkCurrentCredits(orgId: string, appId: string, collection: string, body: CreditCheckRequest): Promise<CreditCheckResponse> {
    const request = { ...body, kind: body.kind.trim() };
    validateKind(request.kind);
    return this.c.post(`${base(orgId, appId, collection)}/check`, request);
  }

  /**
   * Report a spend. A retry with the same `request_id` returns the first
   * answer. Fails with 409 `credits_exhausted` when nothing is left, 400
   * for an unpriced or inactive connector, 503 `credits_upgrading` during a
   * rolling upgrade.
   */
  async reportCurrentCredits(orgId: string, appId: string, collection: string, body: CreditReportRequest): Promise<CreditReportResponse> {
    const request = { ...body, kind: body.kind.trim() };
    validateKind(request.kind);
    if (!request.request_id.trim()) throw CopepodError.invalidArgument('request_id must not be empty');
    return this.c.post(`${base(orgId, appId, collection)}/report`, request);
  }
}
