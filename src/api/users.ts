// Generated from copepod-rust-sdk src/api/users.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/users.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { JsonValue } from '../core/json.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, User } from '../models/index.js';

export class UsersApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List all platform users.
   */
  async listUsers(): Promise<ListResult<User>> {
    return pageOf(await this.c.get('api/platform/users'));
  }

  /**
   * Get a platform user by ID.
   */
  async getUser(id: string): Promise<User> {
    return this.c.get(`api/platform/users/${seg('id', id)}`);
  }

  /**
   * Create a new platform user.
   */
  async createUser(body: object): Promise<User> {
    return this.c.post('api/platform/users', body);
  }

  /**
   * Update a platform user.
   */
  async updateUser(id: string, body: object): Promise<User> {
    return this.c.patch(`api/platform/users/${seg('id', id)}`, body);
  }

  /**
   * Reset a platform user's password (admin).
   */
  async resetPassword(id: string, body: object): Promise<JsonValue> {
    return this.c.post(`api/platform/users/${seg('id', id)}/reset-password`, body);
  }
}
