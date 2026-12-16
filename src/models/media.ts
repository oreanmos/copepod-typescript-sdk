// Ported from copepod-rust-sdk (src/models). Wire names are kept: fields are snake_case.

export interface Bucket {
  id: string;
  org_id: string;
  name: string;
  storage_driver: string;
  config?: string | null;
  created: string;
  updated: string;
}

export interface BucketCreate {
  name: string;
  storage_driver?: string | null;
  config?: string | null;
}

export interface BucketUpdate {
  name?: string | null;
  config?: string | null;
}

export interface CdnRule {
  id: string;
  app_id: string;
  cache_control?: string | null;
  allowed_origins?: string | null;
  custom_headers?: string | null;
  created: string;
  updated: string;
}

export interface CdnRuleUpdate {
  cache_control?: string | null;
  allowed_origins?: string | null;
  custom_headers?: string | null;
}

export interface MediaJob {
  id: string;
  app_id: string;
  source_key: string;
  operation: string;
  params?: string | null;
  output_key?: string | null;
  status: string;
  error?: string | null;
  created: string;
  completed_at?: string | null;
}

export interface MediaJobCreate {
  source_key: string;
  operation: string;
  params?: string | null;
}
