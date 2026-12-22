// Generated from copepod-rust-sdk src/api/dashboard.rs by scripts/port-rust; hand-written parts live in
// scripts/port-rust/manual/dashboard.ts. Edit those, not this file.
import type { CopepodCore } from '../core/client.js';
import type { DashboardGraphs, DashboardStats, OperationsSummary, ResourceInfo, ServerMetrics } from '../models/index.js';

export class DashboardApi {
  constructor(private readonly c: CopepodCore) {}

  /**
   * Get high-level dashboard statistics.
   */
  async getDashboardStats(): Promise<DashboardStats> {
    return this.c.get('api/platform/dashboard/stats');
  }

  /**
   * Get dashboard graph data for the given number of hours.
   */
  async getDashboardGraphs(hours: number): Promise<DashboardGraphs> {
    return this.c.get(`api/platform/dashboard/graphs?hours=${hours}`);
  }

  /**
   * Get server metrics for the given number of hours.
   */
  async getServerMetrics(hours: number): Promise<ServerMetrics> {
    return this.c.get(`api/platform/dashboard/server-metrics?hours=${hours}`);
  }

  /**
   * Get server resource usage information.
   */
  async getResources(): Promise<ResourceInfo> {
    const raw = await this.c.get<Omit<ResourceInfo, 'disk'> & { disk?: { path: string; total_bytes: number; used_bytes: number; available_bytes: number }[] }>('api/platform/dashboard/resources');
    return { ...raw, disk: (raw.disk ?? []).map((d) => ({ ...d, total: d.total_bytes, used: d.used_bytes, available: d.available_bytes })) };
  }

  /**
   * Get the durable production-operations cockpit summary.
   */
  async getOperationsSummary(): Promise<OperationsSummary> {
    return this.c.get('api/platform/dashboard/operations');
  }
}
