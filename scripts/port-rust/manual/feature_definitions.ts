// @imports
import { seg, validateSegment, withQuery } from '../core/path.js';
// @method resolveFeatures
  async resolveFeatures(orgId: string, appId: string, subjectType: string, subjectId: string): Promise<ResolvedFeatures> {
    validateSegment('subject_type', subjectType);
    validateSegment('subject_id', subjectId);
    return this.c.get(
      withQuery(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/features/resolve`, [
        ['subject_type', subjectType],
        ['subject_id', subjectId],
      ]),
    );
  }
