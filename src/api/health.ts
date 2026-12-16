// Generated from copepod-rust-sdk src/api/health.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/health.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { ServingHealthResponse } from '../models/index.js';

export class HealthApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Check whether consistency-sensitive traffic can reach a serving leader.
   *
   * In Raft mode an election or unavailable quorum returns a
   * `crate::CopepodError` for which
   * `crate::CopepodError::is_raft_leader_unavailable` is true. The SDK
   * leaves retry decisions to the caller so mutations are never replayed
   * implicitly.
   */
  async healthServing(): Promise<ServingHealthResponse> {
    return this.c.getPublic('api/platform/health/serving');
  }
}
