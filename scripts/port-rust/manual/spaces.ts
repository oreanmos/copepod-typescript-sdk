// @top
const SPACE_ROLES = ['owner', 'editor', 'viewer', 'contributor', 'moderator'] as const;
// @method createSpace
  async createSpace(orgId: string, appId: string, body: SpaceCreate): Promise<Space> {
    if (body.name.trim() === '') throw CopepodError.invalidArgument('space name must not be empty');
    if (body.kind !== 'private' && body.kind !== 'commons') throw CopepodError.invalidArgument('space kind must be private or commons');
    return this.c.post(`${base(orgId, appId)}/spaces`, body);
  }
// @method getSpaceView
  async getSpaceView(orgId: string, appId: string, spaceId: string): Promise<SpaceView> {
    validateId('space_id', spaceId);
    const value = await this.c.get<JsonObject>(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`);
    return value.role != null
      ? { kind: 'member', space: value as unknown as SpaceWithRole }
      : { kind: 'visitor', space: value as unknown as SpaceVisitor };
  }
// @method renameSpace
  async renameSpace(orgId: string, appId: string, spaceId: string, name: string): Promise<Space> {
    validateId('space_id', spaceId);
    if (name.trim() === '') throw CopepodError.invalidArgument('space name must not be empty');
    return this.c.patch(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}`, { name });
  }
// @method createSpaceInvite
  async createSpaceInvite(orgId: string, appId: string, spaceId: string, body: SpaceInviteCreate): Promise<SpaceInvite> {
    validateId('space_id', spaceId);
    if (body.email.trim() === '') throw CopepodError.invalidArgument('invite email must not be empty');
    if (!(SPACE_ROLES as readonly string[]).includes(body.role)) throw CopepodError.invalidArgument('invite role must be a known role');
    return this.c.post(`${base(orgId, appId)}/spaces/${seg('space_id', spaceId)}/invites`, body);
  }
// @method acceptSpaceInvite
  async acceptSpaceInvite(orgId: string, appId: string, token: string): Promise<SpaceWithRole> {
    if (token.trim() === '') throw CopepodError.invalidArgument('invite token must not be empty');
    return this.c.post(`${base(orgId, appId)}/space-invites/accept`, { token });
  }
// @method previewSpaceInvite
  async previewSpaceInvite(orgId: string, appId: string, token: string): Promise<SpaceInvitePreview> {
    if (token.trim() === '') throw CopepodError.invalidArgument('invite token must not be empty');
    return this.c.postPublic(`${base(orgId, appId)}/space-invites/preview`, { token });
  }
