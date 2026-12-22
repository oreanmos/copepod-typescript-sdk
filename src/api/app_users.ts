// Generated from copepod-rust-sdk src/api/app_users.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/app_users.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ItemsResponse, ListResult, User } from '../models/index.js';

export class AppUsersApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List users of an app.
   */
  async listAppUsers(orgId: string, appId: string): Promise<ListResult<User>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/app-users`));
  }

  /**
   * Get an app user by ID.
   */
  async getAppUser(orgId: string, appId: string, userId: string): Promise<User> {
    const answer = await this.c.get<{ user: User }>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/app-users/${seg('user_id', userId)}`);
    return answer.user;
  }

  /**
   * Get statistics for an app user.
   */
  async getUserStats(orgId: string, appId: string, userId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/app-users/${seg('user_id', userId)}/stats`);
  }

  /**
   * Get achievements for an app user.
   */
  async getUserAchievements(orgId: string, appId: string, userId: string): Promise<JsonValue> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/app-users/${seg('user_id', userId)}/achievements`);
  }

  /**
   * List all achievements for an app.
   */
  async listAchievements(orgId: string, appId: string): Promise<JsonValue[]> {
    const list = await this.c.get<ItemsResponse<JsonValue>>(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/achievements`);
    return list.items;
  }

  /**
   * Create an achievement.
   */
  async createAchievement(orgId: string, appId: string, body: object): Promise<JsonValue> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/achievements`, body);
  }

  /**
   * Update an achievement.
   */
  async updateAchievement(orgId: string, appId: string, achievementId: string, body: object): Promise<JsonValue> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/achievements/${seg('achievement_id', achievementId)}`, body);
  }

  /**
   * Delete an achievement.
   */
  async deleteAchievement(orgId: string, appId: string, achievementId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/apps/${seg('app_id', appId)}/achievements/${seg('achievement_id', achievementId)}`);
  }
}
