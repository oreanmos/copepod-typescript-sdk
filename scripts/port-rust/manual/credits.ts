// @imports
import { CopepodError } from '../core/errors.js';
import { seg } from '../core/path.js';
// @top
function base(orgId: string, appId: string, collection: string): string {
  return `api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/auth/${seg('collection', collection)}/me/credits`;
}

function validateKind(kind: string): void {
  const named = (prefix: string) => kind.startsWith(prefix) && kind.length > prefix.length;
  if (!(kind === 'ai' || named('ai:') || named('connector:'))) {
    throw CopepodError.invalidArgument('kind must be `ai`, `ai:<name>` or `connector:<name>`');
  }
}
// @method checkCurrentCredits
  async checkCurrentCredits(orgId: string, appId: string, collection: string, body: CreditCheckRequest): Promise<CreditCheckResponse> {
    const request = { ...body, kind: body.kind.trim() };
    validateKind(request.kind);
    return this.c.post(`${base(orgId, appId, collection)}/check`, request);
  }
// @method reportCurrentCredits
  async reportCurrentCredits(orgId: string, appId: string, collection: string, body: CreditReportRequest): Promise<CreditReportResponse> {
    const request = { ...body, kind: body.kind.trim() };
    validateKind(request.kind);
    if (!request.request_id.trim()) throw CopepodError.invalidArgument('request_id must not be empty');
    return this.c.post(`${base(orgId, appId, collection)}/report`, request);
  }
