// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

/**
 * High-level dashboard statistics.
 */
export interface DashboardStats {
  total_users?: number | null;
  total_apps?: number | null;
  total_orgs?: number | null;
  total_records?: number | null;
  storage_used?: number | null;
}

/**
 * A single metrics data point.
 */
export interface MetricsPoint {
  timestamp: string;
  value: number;
  label?: string | null;
}

/**
 * Graph data for dashboard charts.
 */
export interface GraphData {
  label: string;
  points: MetricsPoint[];
}

/**
 * Server resource information.
 */
export interface ResourceInfo {
  cpu_usage?: number | null;
  memory_usage?: number | null;
  disk_usage?: DiskUsage | null;
}

/**
 * Disk usage details.
 */
export interface DiskUsage {
  total: number;
  used: number;
  available: number;
}

export interface OperationsBackupSummary {
  total: number;
  protected: number;
  degraded: number;
  critical: number;
  disabled: number;
}

export interface OperationsDeploymentSummary {
  total: number;
  running: number;
  pending: number;
  failed: number;
}

export interface OperationsClusterSummary {
  groups: number;
  active_groups: number;
  active_moves: number;
  ambiguous_moves: number;
  critical_moves: number;
  stale_after_minutes: number;
}

export interface OperationsRecoverySummary {
  break_glass_configured: boolean;
}

export interface OperationsAction {
  severity: string;
  title: string;
  detail: string;
  href: string;
}

export interface OperationsSummary {
  status: string;
  generated_at: string;
  backup: OperationsBackupSummary;
  deployments: OperationsDeploymentSummary;
  cluster: OperationsClusterSummary;
  recovery: OperationsRecoverySummary;
  actions: OperationsAction[];
}
