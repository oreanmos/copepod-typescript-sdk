// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface RetentionPolicy {
  id: string;
  org_id: string;
  resource_type: string;
  retention_days: number;
  action: string;
  enabled: boolean;
  created: string;
  updated: string;
}

export interface RetentionPolicyCreate {
  resource_type: string;
  retention_days: number;
  action?: string | null;
}

export interface RetentionPolicyUpdate {
  retention_days?: number | null;
  action?: string | null;
  enabled?: boolean | null;
}

export interface ExportJob {
  id: string;
  org_id: string;
  app_id?: string | null;
  scope: string;
  format: string;
  status: string;
  output_path?: string | null;
  error?: string | null;
  requested_by: string;
  created: string;
  completed_at?: string | null;
  expires_at?: string | null;
}

export interface ExportJobCreate {
  scope?: string | null;
  app_id?: string | null;
  format?: string | null;
}

export interface DsarRequest {
  id: string;
  org_id: string;
  request_type: string;
  subject_email: string;
  subject_id?: string | null;
  status: string;
  result?: string | null;
  requested_by: string;
  created: string;
  completed_at?: string | null;
}

export interface DsarRequestCreate {
  request_type: string;
  subject_email: string;
  subject_id?: string | null;
}
