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
  /**
   * Requests in the last 24 hours.
   */
  requests_24h?: number | null;
  /**
   * Failed requests in the last 24 hours.
   */
  errors_24h?: number | null;
  avg_duration_ms_24h?: number | null;
}

/**
 * A single metrics data point. No route answers with it; see `ServerMetricsPoint`.
 */
export interface MetricsPoint {
  timestamp: string;
  value: number;
  label?: string | null;
}

/**
 * Graph data for dashboard charts. No route answers with it; see `DashboardGraphs`.
 */
export interface GraphData {
  label: string;
  points: MetricsPoint[];
}

/**
 * Requests in one hour.
 */
export interface HourlyRequestCount {
  /**
   * The start of the hour, ISO 8601.
   */
  hour: string;
  count: number;
}

/**
 * Requests answered with one class of status.
 */
export interface StatusCount {
  /**
   * `2xx`, `4xx`, ...
   */
  status_group: string;
  count: number;
}

/**
 * Requests answered by one handler.
 */
export interface HandlerCount {
  handler_group: string;
  handler_action: string;
  count: number;
}

/**
 * Request counts over the last `hours`.
 */
export interface DashboardGraphs {
  hours: number;
  hourly_distribution: HourlyRequestCount[];
  status_distribution: StatusCount[];
  top_handlers: HandlerCount[];
}

/**
 * One CPU and memory sample.
 */
export interface ServerMetricsPoint {
  /**
   * ISO 8601.
   */
  timestamp: string;
  /**
   * 0 to 100.
   */
  cpu_percent: number;
  memory_used_bytes: number;
  memory_total_bytes: number;
}

/**
 * CPU and memory over the last `hours`.
 */
export interface ServerMetrics {
  hours: number;
  points: ServerMetricsPoint[];
}

/**
 * Server resource information.
 */
export interface ResourceInfo {
  cpu_usage?: number | null;
  memory_usage?: number | null;
  disk_usage?: DiskUsage | null;
  /**
   * Every disk of the server. The three fields above are never sent.
   */
  disk?: DiskUsage[];
  /**
   * When a cache is configured.
   */
  cache?: ResourceCache | null;
}

/**
 * Disk usage details, in bytes.
 */
export interface DiskUsage {
  path?: string;
  /**
   * `total_bytes` on the wire.
   */
  total: number;
  /**
   * `used_bytes` on the wire.
   */
  used: number;
  /**
   * `available_bytes` on the wire.
   */
  available: number;
}

/**
 * The state of the server's cache.
 */
export interface ResourceCache {
  connected: boolean;
  used_memory_bytes: number;
  total_keys: number;
  hit_rate: number;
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
