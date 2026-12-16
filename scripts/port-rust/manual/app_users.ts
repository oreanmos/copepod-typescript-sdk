// The server serves app users under `.../app-users` (router/app_services.rs);
// the Rust SDK's `.../users` routes answer 404. The Dart SDK uses app-users too.
// @method listAppUsers
  async listAppUsers(orgId: string, appId: string): Promise<ListResult<User>> {
    return this.c.get(`${appBase(orgId, appId)}/app-users`);
  }
// @method getAppUser
  async getAppUser(orgId: string, appId: string, userId: string): Promise<User> {
    return this.c.get(`${appBase(orgId, appId)}/app-users/${seg('user_id', userId)}`);
  }
// @method getUserStats
  async getUserStats(orgId: string, appId: string, userId: string): Promise<JsonValue> {
    return this.c.get(`${appBase(orgId, appId)}/app-users/${seg('user_id', userId)}/stats`);
  }
// @method getUserAchievements
  async getUserAchievements(orgId: string, appId: string, userId: string): Promise<JsonValue> {
    return this.c.get(`${appBase(orgId, appId)}/app-users/${seg('user_id', userId)}/achievements`);
  }
