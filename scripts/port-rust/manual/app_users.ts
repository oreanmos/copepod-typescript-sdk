// The server sends the user with roles, stats and achievements around it.
// @method getAppUser
  async getAppUser(orgId: string, appId: string, userId: string): Promise<User> {
    const answer = await this.c.get<{ user: User }>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/app-users/${seg('user_id', userId)}`);
    return answer.user;
  }
