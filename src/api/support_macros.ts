// Generated from copepod-rust-sdk src/api/support_macros.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/support_macros.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { pageOf } from '../core/list.js';
import { seg } from '../core/path.js';
import type { ListResult, SupportMacro } from '../models/index.js';

export class SupportMacrosApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List support macros for an organization.
   */
  async listMacros(orgId: string): Promise<ListResult<SupportMacro>> {
    return pageOf(await this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/support/macros`));
  }

  /**
   * Create a support macro.
   */
  async createMacro(orgId: string, body: object): Promise<SupportMacro> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/support/macros`, body);
  }

  /**
   * Update a support macro.
   */
  async updateMacro(orgId: string, macroId: string, body: object): Promise<SupportMacro> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/support/macros/${seg('macro_id', macroId)}`, body);
  }

  /**
   * Delete a support macro.
   */
  async deleteMacro(orgId: string, macroId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/support/macros/${seg('macro_id', macroId)}`);
  }
}
