// Generated from copepod-rust-sdk src/api/app_errors.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/app_errors.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import type { ErrorReportBatch, ErrorReportResponse } from '../models/index.js';

/** A batch carries at most 50 reports (the server's limit). */
const MAX_BATCH_ITEMS = 50;

export class AppErrorsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Report app error batches for an application
   * (`POST .../apps/{app_id}/errors/reports`).
   *
   * API-key-only: the configured app API key is sent in `X-API-Key` (never a
   * Bearer token) and must carry the
   * `API_KEY_SCOPE_ERRORS_WRITE` scope.
   * Without a configured API key the call fails with
   * `CopepodError::Auth` before any request. The server answers `202`
   * with `accepted` and the per-item `rejected` list (bad items are
   * rejected alone by index while the rest of the batch is stored); a batch
   * must carry 1–50 items, anything else is refused with
   * `CopepodError (kind `invalid_argument`)` before any request. Over 600 accepted
   * reports a minute per app per node the server answers `429 rate_limited`.
   */
  async reportErrors(orgId: string, appId: string, body: ErrorReportBatch): Promise<ErrorReportResponse> {
    if (body.items.length === 0 || body.items.length > MAX_BATCH_ITEMS) {
      throw CopepodError.invalidArgument(`an error report batch carries between 1 and ${MAX_BATCH_ITEMS} items, got ${body.items.length}`);
    }
    return this.c.json({
      method: 'POST',
      path: `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/errors/reports`,
      auth: 'apiKey',
      json: body,
    });
  }
}
