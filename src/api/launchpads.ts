// Generated from copepod-rust-sdk src/api/launchpads.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/launchpads.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import { seg } from '../core/path.js';
import type { Launchpad, LaunchpadLaunchRequest, LaunchpadLaunchResponse, SourceDetectionResult } from '../models/index.js';

export class LaunchpadsApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * List launchpads for an organization.
   */
  async listLaunchpads(orgId: string): Promise<Launchpad[]> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/launchpads`);
  }

  /**
   * Get a launchpad by ID.
   */
  async getLaunchpad(orgId: string, launchpadId: string): Promise<Launchpad> {
    return this.c.get(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}`);
  }

  /**
   * Create a launchpad.
   */
  async createLaunchpad(orgId: string, body: object): Promise<Launchpad> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/launchpads`, body);
  }

  /**
   * Update an existing launchpad.
   */
  async updateLaunchpad(orgId: string, launchpadId: string, body: object): Promise<Launchpad> {
    return this.c.patch(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}`, body);
  }

  /**
   * Delete a launchpad.
   */
  async deleteLaunchpad(orgId: string, launchpadId: string): Promise<void> {
    return this.c.delete(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}`);
  }

  /**
   * Publish the current draft definition of a launchpad.
   */
  async publishLaunchpad(orgId: string, launchpadId: string): Promise<Launchpad> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}/publish`, {  });
  }

  /**
   * Detect source settings from launchpad values before launch.
   */
  async detectLaunchpadSource(orgId: string, launchpadId: string, body: LaunchpadLaunchRequest): Promise<SourceDetectionResult> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}/detect-source`, body);
  }

  /**
   * Launch a published launchpad.
   */
  async launchLaunchpad(orgId: string, launchpadId: string, body: LaunchpadLaunchRequest): Promise<LaunchpadLaunchResponse> {
    return this.c.post(`api/platform/orgs/${seg('org_id', orgId)}/launchpads/${seg('launchpad_id', launchpadId)}/launch`, body);
  }
}
