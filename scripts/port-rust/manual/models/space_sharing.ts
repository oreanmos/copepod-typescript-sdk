// @append
/** The scope that opens the whole Space. */
export function wholeSpaceScope(): ShareLinkScope {
  return 'space';
}

/** The scope that opens one record. */
export function recordScope(collection: string, recordId: string): ShareLinkScope {
  return { record_collection: collection, record_id: recordId };
}
// @type SpaceView
/** A Space as the caller sees it: a member gets its role, a visitor of a commons the public view. */
export type SpaceView = { kind: 'member'; space: SpaceWithRole } | { kind: 'visitor'; space: SpaceVisitor };
