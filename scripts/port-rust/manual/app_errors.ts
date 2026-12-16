// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
import type { ErrorReportBatch, ErrorReportResponse } from '../models/index.js';
// @top
/** A batch carries at most 50 reports (the server's limit). */
const MAX_BATCH_ITEMS = 50;
// @method reportErrors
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
