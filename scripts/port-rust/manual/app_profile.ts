// @top
function profilePath(orgId: string, appId: string, collection: string): string {
  return `${base(orgId, appId)}/auth/${seg('collection', collection)}/me/profile`;
}
